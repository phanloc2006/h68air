#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod constants;
mod effects;
mod hid_manager;
mod live_encoder;
mod protocol;
mod raw_input;
mod store;
mod wireless8k;

use constants::{key_index_by_id, HERO68_KEYS, KEY_COUNT};
use effects::Hero68EffectEngine;
use hid_manager::{
    check_aula_hub_running, close_aula_hub, ConnectionState, FullDeviceSnapshot, HidLogEntry,
    HidManager,
};
use live_encoder::LiveFrameEncoder;
use protocol::{
    build_report, CalibrationRangeRecord, DeviceInfo, KeyActuationConfig, KeyDeadZoneConfig,
    KeyRapidTriggerConfig, RgbColor, RgbZoneConfig,
};
use serde::Serialize;
use std::collections::HashMap;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use store::{set_windows_autostart, PersistedStore, StoreManager};
use tauri::menu::{MenuBuilder, MenuItemBuilder};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, RunEvent, State, WebviewWindowBuilder, WindowEvent};

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct DynamicRuntimeStatus {
    active_effect_id: Option<String>,
    key_brightness: u8,
    key_speed: u16,
    fps: u16,
    packets: u8,
    groups: u8,
}

#[derive(Clone, Serialize)]
#[serde(rename_all = "camelCase")]
struct LiveFrameEvent {
    /// Flat 68 * 3 = 204 RGB bytes in HERO68_KEYS order for zero-overhead Canvas 2D draw!
    rgb: Vec<u8>,
    fps: u16,
    packets: u8,
    groups: u8,
}

struct DynamicControl {
    effect_id: Option<String>,
    reset_needed: bool,
    key_brightness: u8, // 0..100
    key_speed: u16,     // 0..250
    last_frame: [RgbColor; KEY_COUNT],
    fps: u16,
    packets: u8,
    groups: u8,
}

impl Default for DynamicControl {
    fn default() -> Self {
        Self {
            effect_id: None,
            reset_needed: false,
            key_brightness: 85,
            key_speed: 100,
            last_frame: [[0, 0, 0]; KEY_COUNT],
            fps: 0,
            packets: 0,
            groups: 0,
        }
    }
}

struct AppState {
    hid: Arc<Mutex<HidManager>>,
    store: Arc<Mutex<StoreManager>>,
    dyn_ctrl: Arc<Mutex<DynamicControl>>,
    key_queue: Arc<Mutex<Vec<usize>>>,
    is_quitting: Arc<AtomicBool>,
    stop_threads: Arc<AtomicBool>,
}

fn open_or_focus_main_window(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.unminimize();
        let _ = win.show();
        let _ = win.set_focus();
    } else if let Some(cfg) = app.config().app.windows.first() {
        if let Ok(win) = WebviewWindowBuilder::from_config(app, cfg).and_then(|b| b.build()) {
            let _ = win.set_focus();
        }
    }
}

fn emit_state_if_open(app: &AppHandle, st: &ConnectionState) {
    if app.get_webview_window("main").is_some() {
        let _ = app.emit("hid:state", st);
    }
}

// ==================== TAURI COMMANDS (ALL BLOCKING HID/IO RUNS OFF MAIN UI THREAD) ====================

async fn run_blocking<F, R>(f: F) -> R
where
    F: FnOnce() -> R + Send + 'static,
    R: Send + 'static,
{
    tauri::async_runtime::spawn_blocking(f)
        .await
        .expect("blocking task panicked")
}

#[tauri::command]
async fn get_state(state: State<'_, AppState>) -> Result<ConnectionState, String> {
    let hid = Arc::clone(&state.hid);
    Ok(run_blocking(move || hid.lock().unwrap().get_state()).await)
}

#[tauri::command]
async fn scan_device(app: AppHandle, state: State<'_, AppState>) -> Result<ConnectionState, String> {
    let hid = Arc::clone(&state.hid);
    let st = run_blocking(move || hid.lock().unwrap().scan_and_connect()).await;
    emit_state_if_open(&app, &st);
    Ok(st)
}

#[tauri::command]
async fn set_mock_mode(app: AppHandle, state: State<'_, AppState>, enabled: bool) -> Result<ConnectionState, String> {
    let hid = Arc::clone(&state.hid);
    let st = run_blocking(move || hid.lock().unwrap().set_mock_mode(enabled)).await;
    emit_state_if_open(&app, &st);
    Ok(st)
}

#[tauri::command]
async fn get_logs(state: State<'_, AppState>) -> Result<Vec<HidLogEntry>, String> {
    let hid = Arc::clone(&state.hid);
    Ok(run_blocking(move || hid.lock().unwrap().get_logs()).await)
}

#[tauri::command]
async fn clear_logs(state: State<'_, AppState>) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    run_blocking(move || hid.lock().unwrap().clear_logs()).await;
    Ok(true)
}

#[derive(Serialize)]
struct RawReply {
    ok: bool,
    hex: Option<String>,
}

#[tauri::command]
async fn send_raw(state: State<'_, AppState>, cmd: u8, zone: u8, data: Vec<u8>) -> Result<RawReply, String> {
    let hid = Arc::clone(&state.hid);
    Ok(run_blocking(move || {
        let pkt = build_report(cmd, zone, 0, 1, 0, &data);
        let lbl = format!("RAW 0x{:02X} z={}", cmd, zone);
        let mut h = hid.lock().unwrap();
        match h.request(pkt, cmd, Some(zone), &lbl, 700, false) {
            Some(r) => RawReply {
                ok: true,
                hex: Some(r.raw.iter().map(|b| format!("{:02X}", b)).collect()),
            },
            None => RawReply { ok: false, hex: None },
        }
    })
    .await)
}

#[tauri::command]
async fn read_snapshot(app: AppHandle, state: State<'_, AppState>) -> Result<FullDeviceSnapshot, String> {
    let hid = Arc::clone(&state.hid);
    let (snap, st) = run_blocking(move || {
        let mut h = hid.lock().unwrap();
        let snap = h.read_full_snapshot();
        let st = h.get_state();
        (snap, st)
    })
    .await;
    emit_state_if_open(&app, &st);
    Ok(snap)
}

#[tauri::command]
async fn read_info(app: AppHandle, state: State<'_, AppState>) -> Result<DeviceInfo, String> {
    let hid = Arc::clone(&state.hid);
    let (info, st) = run_blocking(move || {
        let mut h = hid.lock().unwrap();
        let info = h.read_device_info();
        let st = h.get_state();
        (info, st)
    })
    .await;
    emit_state_if_open(&app, &st);
    Ok(info)
}

#[tauri::command]
async fn write_rgb_zone(state: State<'_, AppState>, zone: u8, cfg: RgbZoneConfig) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    Ok(run_blocking(move || hid.lock().unwrap().write_rgb_zone(zone, &cfg)).await)
}

#[tauri::command]
async fn write_per_key(
    state: State<'_, AppState>,
    colors: HashMap<String, RgbColor>,
    switch_mode: Option<bool>,
    brightness: Option<u8>,
) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    Ok(run_blocking(move || {
        hid.lock().unwrap().write_per_key_colors(
            &colors,
            switch_mode.unwrap_or(true),
            brightness.unwrap_or(20),
        )
    })
    .await)
}

#[tauri::command]
async fn read_per_key(state: State<'_, AppState>) -> Result<HashMap<String, RgbColor>, String> {
    let hid = Arc::clone(&state.hid);
    Ok(run_blocking(move || hid.lock().unwrap().read_per_key_colors()).await)
}

// --- Native 60 FPS Dynamic Effect Commands ---

#[tauri::command]
async fn start_dynamic_effect(
    state: State<'_, AppState>,
    effect_id: String,
    key_brightness: u8,
    key_speed: u16,
    side_cfg: Option<RgbZoneConfig>,
) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    let dyn_ctrl = Arc::clone(&state.dyn_ctrl);
    let store = Arc::clone(&state.store);
    Ok(run_blocking(move || {
        if let Some(cfg) = side_cfg {
            let mut h = hid.lock().unwrap();
            let _ = h.write_rgb_zone(6, &cfg);
        }
        {
            let mut ctrl = dyn_ctrl.lock().unwrap();
            ctrl.effect_id = Some(effect_id.clone());
            ctrl.reset_needed = true;
            ctrl.key_brightness = key_brightness.min(100);
            ctrl.key_speed = key_speed.min(250);
        }
        {
            let mut st = store.lock().unwrap();
            let mut cur = st.get();
            cur.last_dynamic_effect_id = Some(effect_id);
            st.save(cur);
        }
        true
    })
    .await)
}

#[tauri::command]
fn update_dynamic_params(state: State<AppState>, key_brightness: u8, key_speed: u16) -> bool {
    let mut ctrl = state.dyn_ctrl.lock().unwrap();
    ctrl.key_brightness = key_brightness.min(100);
    ctrl.key_speed = key_speed.min(250);
    true
}

#[tauri::command]
async fn stop_dynamic_effect(state: State<'_, AppState>, clear_saved: Option<bool>) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    let dyn_ctrl = Arc::clone(&state.dyn_ctrl);
    let store = Arc::clone(&state.store);
    Ok(run_blocking(move || {
        let was_running = {
            let mut ctrl = dyn_ctrl.lock().unwrap();
            let was = ctrl.effect_id.is_some();
            ctrl.effect_id = None;
            ctrl.fps = 0;
            ctrl.packets = 0;
            ctrl.groups = 0;
            was
        };
        if clear_saved.unwrap_or(true) {
            let mut st = store.lock().unwrap();
            let mut cur = st.get();
            if cur.last_dynamic_effect_id.is_some() {
                cur.last_dynamic_effect_id = None;
                st.save(cur);
            }
        }
        if was_running {
            let _ = hid.lock().unwrap().stop_live_rgb();
        }
        true
    })
    .await)
}

#[tauri::command]
fn get_dynamic_status(state: State<AppState>) -> DynamicRuntimeStatus {
    let ctrl = state.dyn_ctrl.lock().unwrap();
    DynamicRuntimeStatus {
        active_effect_id: ctrl.effect_id.clone(),
        key_brightness: ctrl.key_brightness,
        key_speed: ctrl.key_speed,
        fps: ctrl.fps,
        packets: ctrl.packets,
        groups: ctrl.groups,
    }
}

#[tauri::command]
fn trigger_dynamic_key(state: State<AppState>, key_id: String) {
    if let Some(idx) = key_index_by_id(&key_id) {
        if let Ok(mut q) = state.key_queue.lock() {
            if q.len() < 64 {
                q.push(idx);
            }
        }
    }
}

#[tauri::command]
fn capture_live_frame(state: State<AppState>) -> HashMap<String, RgbColor> {
    let frame = state.dyn_ctrl.lock().unwrap().last_frame;
    HERO68_KEYS
        .iter()
        .enumerate()
        .map(|(i, k)| (k.id.to_string(), frame[i]))
        .collect()
}

// --- HE Magnetic Switch, Advanced, Remap, Settings Commands ---

#[tauri::command]
async fn write_actuation(state: State<'_, AppState>, list: Vec<KeyActuationConfig>, layer: Option<u8>) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    Ok(run_blocking(move || hid.lock().unwrap().write_actuation(&list, layer.unwrap_or(0))).await)
}

#[tauri::command]
async fn write_rt(state: State<'_, AppState>, list: Vec<KeyRapidTriggerConfig>, layer: Option<u8>) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    Ok(run_blocking(move || hid.lock().unwrap().write_rapid_trigger(&list, layer.unwrap_or(0))).await)
}

#[tauri::command]
async fn write_dead_zone(state: State<'_, AppState>, list: Vec<KeyDeadZoneConfig>, layer: Option<u8>) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    Ok(run_blocking(move || hid.lock().unwrap().write_deadzone(&list, layer.unwrap_or(0))).await)
}

#[tauri::command]
async fn set_socd(state: State<'_, AppState>, layer: u8, key_a: String, key_b: String, mode: u8) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    Ok(run_blocking(move || hid.lock().unwrap().set_socd(layer, &key_a, &key_b, mode)).await)
}

#[tauri::command]
async fn set_mod_tap(state: State<'_, AppState>, layer: u8, key_id: String, tap_code: u32, hold_code: u32, delay_ms: u16) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    Ok(run_blocking(move || hid.lock().unwrap().set_mod_tap(layer, &key_id, tap_code, hold_code, delay_ms)).await)
}

#[tauri::command]
async fn set_toggle(state: State<'_, AppState>, layer: u8, key_id: String, keycode: u32, delay_ms: u16) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    Ok(run_blocking(move || hid.lock().unwrap().set_toggle(layer, &key_id, keycode, delay_ms)).await)
}

#[tauri::command]
async fn delete_adv(state: State<'_, AppState>, layer: u8, key_id: String) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    Ok(run_blocking(move || hid.lock().unwrap().delete_adv(layer, &key_id)).await)
}

#[tauri::command]
async fn cal_start(state: State<'_, AppState>) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    Ok(run_blocking(move || hid.lock().unwrap().cal_start()).await)
}

#[tauri::command]
async fn cal_stop(state: State<'_, AppState>) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    Ok(run_blocking(move || hid.lock().unwrap().cal_stop()).await)
}

#[tauri::command]
async fn cal_ranges(state: State<'_, AppState>) -> Result<Vec<CalibrationRangeRecord>, String> {
    let hid = Arc::clone(&state.hid);
    Ok(run_blocking(move || hid.lock().unwrap().cal_ranges()).await)
}

#[tauri::command]
async fn write_remap(state: State<'_, AppState>, layer: u8, mappings: Vec<(String, u32)>) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    Ok(run_blocking(move || hid.lock().unwrap().write_remap(layer, &mappings)).await)
}

#[tauri::command]
async fn select_slot(app: AppHandle, state: State<'_, AppState>, slot: u8) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    let (ok, st) = run_blocking(move || {
        let mut h = hid.lock().unwrap();
        let ok = h.select_slot(slot);
        let st = h.get_state();
        (ok, st)
    })
    .await;
    if ok {
        emit_state_if_open(&app, &st);
    }
    Ok(ok)
}

#[tauri::command]
async fn write_slot_name(state: State<'_, AppState>, slot: u8, name: String) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    Ok(run_blocking(move || hid.lock().unwrap().write_slot_name(slot, &name)).await)
}

#[tauri::command]
async fn set_polling(app: AppHandle, state: State<'_, AppState>, rate: u32) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    let (ok, st) = run_blocking(move || {
        let mut h = hid.lock().unwrap();
        let ok = h.set_polling(rate);
        let st = h.get_state();
        (ok, st)
    })
    .await;
    if ok {
        emit_state_if_open(&app, &st);
    }
    Ok(ok)
}

#[tauri::command]
async fn set_win_lock(app: AppHandle, state: State<'_, AppState>, v: bool) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    let (ok, st) = run_blocking(move || {
        let mut h = hid.lock().unwrap();
        let ok = h.set_win_lock(v);
        let st = h.get_state();
        (ok, st)
    })
    .await;
    if ok {
        emit_state_if_open(&app, &st);
    }
    Ok(ok)
}

#[tauri::command]
async fn set_os_mode(app: AppHandle, state: State<'_, AppState>, is_mac: bool) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    let (ok, st) = run_blocking(move || {
        let mut h = hid.lock().unwrap();
        let ok = h.set_os_mode(is_mac);
        let st = h.get_state();
        (ok, st)
    })
    .await;
    if ok {
        emit_state_if_open(&app, &st);
    }
    Ok(ok)
}

#[tauri::command]
async fn set_sleep(app: AppHandle, state: State<'_, AppState>, s: u16) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    let (ok, st) = run_blocking(move || {
        let mut h = hid.lock().unwrap();
        let ok = h.set_sleep(s);
        let st = h.get_state();
        (ok, st)
    })
    .await;
    if ok {
        emit_state_if_open(&app, &st);
    }
    Ok(ok)
}

#[tauri::command]
async fn set_hall_debounce(app: AppHandle, state: State<'_, AppState>, v: bool) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    let (ok, st) = run_blocking(move || {
        let mut h = hid.lock().unwrap();
        let ok = h.set_hall_debounce(v);
        let st = h.get_state();
        (ok, st)
    })
    .await;
    if ok {
        emit_state_if_open(&app, &st);
    }
    Ok(ok)
}

#[tauri::command]
async fn set_auto_cal(app: AppHandle, state: State<'_, AppState>, v: bool) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    let (ok, st) = run_blocking(move || {
        let mut h = hid.lock().unwrap();
        let ok = h.set_auto_cal(v);
        let st = h.get_state();
        (ok, st)
    })
    .await;
    if ok {
        emit_state_if_open(&app, &st);
    }
    Ok(ok)
}

#[tauri::command]
async fn factory_reset(state: State<'_, AppState>) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    Ok(run_blocking(move || hid.lock().unwrap().factory_reset()).await)
}

#[tauri::command]
async fn check_aula_hub() -> Result<bool, String> {
    Ok(run_blocking(check_aula_hub_running).await)
}

#[tauri::command]
async fn close_aula_hub_cmd(app: AppHandle, state: State<'_, AppState>) -> Result<bool, String> {
    let hid = Arc::clone(&state.hid);
    let st = run_blocking(move || {
        close_aula_hub();
        std::thread::sleep(Duration::from_millis(450));
        hid.lock().unwrap().scan_and_connect()
    })
    .await;
    emit_state_if_open(&app, &st);
    Ok(st.connected)
}

#[tauri::command]
fn get_store(state: State<AppState>) -> PersistedStore {
    state.store.lock().unwrap().get()
}

#[tauri::command]
async fn save_store(state: State<'_, AppState>, next: PersistedStore) -> Result<PersistedStore, String> {
    let store = Arc::clone(&state.store);
    Ok(run_blocking(move || store.lock().unwrap().save(next)).await)
}

#[tauri::command]
async fn set_auto_start(enabled: bool) -> Result<bool, String> {
    Ok(run_blocking(move || set_windows_autostart(enabled)).await)
}

fn spawn_60fps_led_engine(
    app: AppHandle,
    hid: Arc<Mutex<HidManager>>,
    dyn_ctrl: Arc<Mutex<DynamicControl>>,
    key_queue: Arc<Mutex<Vec<usize>>>,
    stop_flag: Arc<AtomicBool>,
) {
    std::thread::Builder::new()
        .name("h68air-60fps".into())
        .spawn(move || {
            let mut engine = Hero68EffectEngine::default();
            let mut encoder = LiveFrameEncoder::default();
            let mut sim_time: f32 = 0.0;
            let mut last_tick = Instant::now();
            let mut next_deadline = Instant::now();
            let mut frames_in_window: u16 = 0;
            let mut current_fps: u16 = 0;
            let mut fps_start = Instant::now();
            let mut preview_divider: u8 = 0;
            let frame_period = Duration::from_micros(16_667); // Locked 60 FPS!

            while !stop_flag.load(Ordering::Relaxed) {
                let (eff_opt, reset, key_br, key_sp) = {
                    let mut ctrl = dyn_ctrl.lock().unwrap();
                    let r = ctrl.reset_needed;
                    ctrl.reset_needed = false;
                    (ctrl.effect_id.clone(), r, ctrl.key_brightness, ctrl.key_speed)
                };

                let Some(eff_id) = eff_opt else {
                    std::thread::sleep(Duration::from_millis(35));
                    last_tick = Instant::now();
                    next_deadline = Instant::now();
                    fps_start = Instant::now();
                    frames_in_window = 0;
                    continue;
                };

                if reset {
                    engine.reset();
                    encoder.reset();
                    sim_time = 0.0;
                    last_tick = Instant::now();
                    next_deadline = Instant::now();
                }

                // Drain global Windows Raw Input + canvas key triggers (0ms lock contention)
                if let Ok(mut q) = key_queue.try_lock() {
                    for idx in q.drain(..) {
                        engine.trigger_key(idx);
                    }
                }

                let now = Instant::now();
                let dt = now.duration_since(last_tick).as_secs_f32().min(0.1);
                last_tick = now;
                sim_time += dt * (key_sp as f32 / 100.0);

                let raw_frame = engine.render_frame(&eff_id, sim_time, key_br as f32 / 100.0);
                let encoded = encoder.prepare(&raw_frame);

                // Write atomic CMD 0x08 SRAM batch (60 FPS on Wired USB-C, 30 FPS on 2.4G 8K Wireless)
                let mut sent_packets = encoded.packets.len() as u8;
                let mut wireless_8k = false;
                if let Ok(mut h) = hid.try_lock() {
                    wireless_8k = h.is_wireless_8k();
                    if h.is_connected_or_mock() {
                        let (_, cnt) = h.write_live_frame(&encoded.packets, &encoded.body);
                        if cnt > 0 {
                            sent_packets = cnt;
                        }
                    }
                }

                frames_in_window += 1;
                if now.duration_since(fps_start) >= Duration::from_secs(1) {
                    current_fps = frames_in_window;
                    frames_in_window = 0;
                    fps_start = now;
                }

                {
                    let mut ctrl = dyn_ctrl.lock().unwrap();
                    ctrl.last_frame = encoded.quantized;
                    ctrl.fps = current_fps;
                    ctrl.packets = sent_packets;
                    ctrl.groups = encoded.group_count;
                }

                // Emit compact 204-byte preview frame at ~30 FPS ONLY when main WebView window exists!
                preview_divider = preview_divider.wrapping_add(1);
                if wireless_8k || preview_divider % 2 == 0 {
                    if let Some(win) = app.get_webview_window("main") {
                        if win.is_visible().unwrap_or(false) && !win.is_minimized().unwrap_or(false) {
                            let mut flat = Vec::with_capacity(KEY_COUNT * 3);
                            for c in &encoded.quantized {
                                flat.push(c[0]);
                                flat.push(c[1]);
                                flat.push(c[2]);
                            }
                            let _ = win.emit(
                                "live:frame",
                                LiveFrameEvent {
                                    rgb: flat,
                                    fps: current_fps,
                                    packets: sent_packets,
                                    groups: encoded.group_count,
                                },
                            );
                        }
                    }
                }

                // Monotonic deadline pacing: 16.667ms (60 FPS) Wired USB-C, 33.333ms (30 FPS) 2.4G 8K Wireless
                let period = if wireless_8k {
                    Duration::from_micros(33_333)
                } else {
                    frame_period
                };
                next_deadline += period;
                let after = Instant::now();
                if next_deadline <= after {
                    next_deadline = after + period;
                } else {
                    std::thread::sleep(next_deadline - after);
                }
            }
        })
        .ok();
}

fn spawn_hotplug_watcher(
    app: AppHandle,
    hid: Arc<Mutex<HidManager>>,
    stop_flag: Arc<AtomicBool>,
) {
    std::thread::Builder::new()
        .name("h68air-hotplug".into())
        .spawn(move || {
            let mut first = true;
            while !stop_flag.load(Ordering::Relaxed) {
                if first {
                    first = false;
                } else {
                    std::thread::sleep(Duration::from_millis(3500));
                }
                if stop_flag.load(Ordering::Relaxed) {
                    break;
                }
                let mut h = hid.lock().unwrap();
                let st = h.get_state();
                if !st.mock_enabled && !st.connected {
                    let next = h.scan_and_connect();
                    if next.connected {
                        let _ = h.read_device_info();
                        let updated = h.get_state();
                        drop(h);
                        emit_state_if_open(&app, &updated);
                    }
                }
            }
        })
        .ok();
}

fn main() {
    #[cfg(windows)]
    unsafe {
        // Set Windows OS timer resolution to 1ms so 60 FPS sleep deadlines stay rock-steady
        windows_sys::Win32::Media::timeBeginPeriod(1);
    }

    let start_minimized = std::env::args().any(|a| a == "--minimized");

    let hid = Arc::new(Mutex::new(HidManager::new()));
    let store = Arc::new(Mutex::new(StoreManager::load_default()));
    let dyn_ctrl = Arc::new(Mutex::new(DynamicControl::default()));
    let key_queue = Arc::new(Mutex::new(Vec::<usize>::with_capacity(64)));
    let is_quitting = Arc::new(AtomicBool::new(false));
    let stop_threads = Arc::new(AtomicBool::new(false));

    // Auto-resume last active dynamic effect on startup (if saved in h68air-store.json)!
    {
        let saved = store.lock().unwrap().get();
        if let Some(last_eff) = saved.last_dynamic_effect_id.clone() {
            let prof = saved.profile_lighting.get(&format!("dyn:{}", last_eff));
            let mut ctrl = dyn_ctrl.lock().unwrap();
            ctrl.effect_id = Some(last_eff);
            ctrl.reset_needed = true;
            ctrl.key_brightness = prof.map_or(85, |p| p.key_brightness.min(100));
            ctrl.key_speed = prof.map_or(100, |p| p.key_speed.min(250));
        }
    }

    // Spawn non-blocking Windows Raw Input listener (0ms latency, anti-cheat safe, global)
    raw_input::spawn_global_raw_input_listener(Arc::clone(&key_queue));

    let app_state = AppState {
        hid: Arc::clone(&hid),
        store: Arc::clone(&store),
        dyn_ctrl: Arc::clone(&dyn_ctrl),
        key_queue: Arc::clone(&key_queue),
        is_quitting: Arc::clone(&is_quitting),
        stop_threads: Arc::clone(&stop_threads),
    };

    let hid_for_exit = Arc::clone(&hid);
    let stop_for_exit = Arc::clone(&stop_threads);
    let quit_for_run = Arc::clone(&is_quitting);
    let store_for_run = Arc::clone(&store);

    let app = tauri::Builder::default()
        .manage(app_state)
        .setup(move |app| {
            let handle = app.handle().clone();
            hid.lock().unwrap().set_app_handle(handle.clone());

            // Destroy initial window immediately if launched with --minimized (autostart)
            if start_minimized {
                if let Some(win) = app.get_webview_window("main") {
                    let _ = win.destroy();
                }
            }

            // Build native System Tray icon & Vietnamese menu
            let open_item = MenuItemBuilder::with_id("open", "Mở h68air").build(app)?;
            let stop_led_item = MenuItemBuilder::with_id("stop_led", "Dừng LED động (Về mặc định phím)").build(app)?;
            let quit_item = MenuItemBuilder::with_id("quit", "Thoát hoàn toàn").build(app)?;
            let menu = MenuBuilder::new(app)
                .items(&[&open_item, &stop_led_item, &quit_item])
                .build()?;

            let icon = app.default_window_icon().cloned();
            let mut tray_builder = TrayIconBuilder::new()
                .tooltip("h68air — AULA HERO 68 HE Air (60 FPS Native)")
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(move |app_h, event| match event.id().as_ref() {
                    "open" => open_or_focus_main_window(app_h),
                    "stop_led" => {
                        let st = app_h.state::<AppState>();
                        {
                            let mut ctrl = st.dyn_ctrl.lock().unwrap();
                            ctrl.effect_id = None;
                            ctrl.fps = 0;
                        }
                        {
                            let mut store_m = st.store.lock().unwrap();
                            let mut cur = store_m.get();
                            cur.last_dynamic_effect_id = None;
                            store_m.save(cur);
                        }
                        let _ = st.hid.lock().unwrap().stop_live_rgb();
                    }
                    "quit" => {
                        let st = app_h.state::<AppState>();
                        st.is_quitting.store(true, Ordering::SeqCst);
                        st.stop_threads.store(true, Ordering::SeqCst);
                        {
                            let mut ctrl = st.dyn_ctrl.lock().unwrap();
                            ctrl.effect_id = None;
                        }
                        let _ = st.hid.lock().unwrap().stop_live_rgb();
                        app_h.exit(0);
                    }
                    _ => {}
                })
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        open_or_focus_main_window(tray.app_handle());
                    }
                });

            if let Some(ic) = icon {
                tray_builder = tray_builder.icon(ic);
            }
            let _tray = tray_builder.build(app)?;

            // Start 60 FPS Native LED Engine + Hotplug Watcher
            spawn_60fps_led_engine(
                handle.clone(),
                Arc::clone(&hid),
                Arc::clone(&dyn_ctrl),
                Arc::clone(&key_queue),
                Arc::clone(&stop_threads),
            );
            spawn_hotplug_watcher(handle, Arc::clone(&hid), Arc::clone(&stop_threads));

            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                let st = window.state::<AppState>();
                let min_tray = st.store.lock().unwrap().get().minimize_to_tray;
                if min_tray && !st.is_quitting.load(Ordering::SeqCst) {
                    // Destroy WebView completely to drop RAM to ~8-12MB while Rust keeps 60 FPS LED + Raw Input alive!
                    api.prevent_close();
                    let _ = window.destroy();
                }
            }
        })
        .invoke_handler(tauri::generate_handler![
            get_state,
            scan_device,
            set_mock_mode,
            get_logs,
            clear_logs,
            send_raw,
            read_snapshot,
            read_info,
            write_rgb_zone,
            write_per_key,
            read_per_key,
            start_dynamic_effect,
            update_dynamic_params,
            stop_dynamic_effect,
            get_dynamic_status,
            trigger_dynamic_key,
            capture_live_frame,
            write_actuation,
            write_rt,
            write_dead_zone,
            set_socd,
            set_mod_tap,
            set_toggle,
            delete_adv,
            cal_start,
            cal_stop,
            cal_ranges,
            write_remap,
            select_slot,
            write_slot_name,
            set_polling,
            set_win_lock,
            set_os_mode,
            set_sleep,
            set_hall_debounce,
            set_auto_cal,
            factory_reset,
            check_aula_hub,
            close_aula_hub_cmd,
            get_store,
            save_store,
            set_auto_start,
        ])
        .build(tauri::generate_context!())
        .expect("Failed to build h68air Tauri application");

    app.run(move |_app_handle, event| match event {
        RunEvent::ExitRequested { api, .. } => {
            let min_tray = store_for_run.lock().unwrap().get().minimize_to_tray;
            if min_tray && !quit_for_run.load(Ordering::SeqCst) {
                // Keep Rust backend alive in system tray when WebView window is destroyed!
                api.prevent_exit();
            }
        }
        RunEvent::Exit => {
            stop_for_exit.store(true, Ordering::SeqCst);
            let _ = hid_for_exit.lock().unwrap().stop_live_rgb();
            #[cfg(windows)]
            unsafe {
                windows_sys::Win32::Media::timeEndPeriod(1);
            }
        }
        _ => {}
    });
}
