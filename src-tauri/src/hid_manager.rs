use crate::constants::{
    key_id_by_pos, HERO68_DEVICES, HERO68_KEYS, POLLING_RATES, REPORT_LENGTH,
};
use crate::protocol::{
    build_actuation_batches, build_deadzone_batches, build_delete_adv_packet,
    build_live_idle_packet, build_mod_tap_packet, build_per_key_packets, build_remap_batches,
    build_report, build_rgb_mode_packet, build_rt_batches, build_slot_name_packet,
    build_socd_packet, build_toggle_packet, decode_actuation_records, decode_deadzone_records,
    decode_report, decode_rgb_colors, decode_rt_records, u16be, CalibrationRangeRecord,
    DecodedReport, DeviceInfo, KeyActuationConfig, KeyDeadZoneConfig, KeyRapidTriggerConfig,
    RgbColor, RgbZoneConfig,
};
use crate::wireless8k::{
    build_w8k_live_idle_packet, build_w8k_live_packets, Wireless8KState,
};
use hidapi::{HidApi, HidDevice};
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, VecDeque};
use std::os::windows::process::CommandExt;
use std::process::Command;
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter, Manager};

const CREATE_NO_WINDOW: u32 = 0x0800_0000;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HidLogEntry {
    pub id: u64,
    pub timestamp: String,
    pub direction: String, // "TX" | "RX" | "INFO" | "ERR"
    pub label: String,
    pub hex: String,
    pub length: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConnectionState {
    pub connected: bool,
    pub mode: String, // "usb" | "2.4g" | "mock" | "disconnected"
    pub product_name: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub vid: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pid: Option<String>,
    pub mock_enabled: bool,
    pub info: DeviceInfo,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FullDeviceSnapshot {
    pub info: DeviceInfo,
    pub keys_rgb: RgbZoneConfig,
    pub side_rgb: RgbZoneConfig,
    pub per_key_colors: HashMap<String, RgbColor>,
    pub actuation: Vec<KeyActuationConfig>,
    pub rapid_trigger: Vec<KeyRapidTriggerConfig>,
    pub dead_zone: Vec<KeyDeadZoneConfig>,
    pub slot_names: Vec<String>,
}

fn format_hex(bytes: &[u8], max_bytes: usize) -> String {
    let take = bytes.len().min(max_bytes);
    let mut s = String::with_capacity(take * 3 + 12);
    for (i, &b) in bytes[..take].iter().enumerate() {
        if i > 0 {
            s.push(' ');
        }
        s.push_str(&format!("{:02X}", b));
    }
    if bytes.len() > max_bytes {
        s.push_str(&format!(" ... ({}B)", bytes.len()));
    }
    s
}

fn format_timestamp() -> String {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    // Local UTC+7 approximation or simple HH:MM:SS
    let local = secs + 7 * 3600;
    let h = (local / 3600) % 24;
    let m = (local / 60) % 60;
    let s = local % 60;
    format!("{:02}:{:02}:{:02}", h, m, s)
}

pub struct HidManager {
    api: Option<HidApi>,
    device: Option<HidDevice>,
    is_wireless_8k: bool,
    w8k: Wireless8KState,
    state: ConnectionState,
    logs: VecDeque<HidLogEntry>,
    log_seq: u64,
    pub live_active: bool,
    app_handle: Option<AppHandle>,
}

impl HidManager {
    pub fn new() -> Self {
        let api = HidApi::new().ok();
        Self {
            api,
            device: None,
            is_wireless_8k: false,
            w8k: Wireless8KState::default(),
            state: ConnectionState {
                connected: false,
                mode: "disconnected".into(),
                product_name: "AULA HERO 68 Air (Đang tìm phím...)".into(),
                vid: None,
                pid: None,
                mock_enabled: false,
                info: DeviceInfo::default(),
            },
            logs: VecDeque::with_capacity(260),
            log_seq: 1,
            live_active: false,
            app_handle: None,
        }
    }

    pub fn is_wireless_8k(&self) -> bool {
        self.is_wireless_8k
    }

    pub fn set_app_handle(&mut self, app: AppHandle) {
        self.app_handle = Some(app);
    }

    pub fn push_log(&mut self, dir: &str, label: impl Into<String>, payload: Option<&[u8]>) -> HidLogEntry {
        let entry = HidLogEntry {
            id: self.log_seq,
            timestamp: format_timestamp(),
            direction: dir.to_string(),
            label: label.into(),
            hex: payload.map(|p| format_hex(p, 24)).unwrap_or_default(),
            length: payload.map(|p| p.len()).unwrap_or(0),
        };
        self.log_seq += 1;
        self.logs.push_front(entry.clone());
        while self.logs.len() > 250 {
            self.logs.pop_back();
        }
        if let Some(app) = &self.app_handle {
            if app.get_webview_window("main").is_some() {
                let _ = app.emit("hid:log", &entry);
            }
        }
        entry
    }

    pub fn get_logs(&self) -> Vec<HidLogEntry> {
        self.logs.iter().cloned().collect()
    }

    pub fn clear_logs(&mut self) {
        self.logs.clear();
    }

    pub fn get_state(&self) -> ConnectionState {
        self.state.clone()
    }

    pub fn is_connected_or_mock(&self) -> bool {
        self.state.connected || self.state.mock_enabled
    }

    pub fn set_mock_mode(&mut self, enabled: bool) -> ConnectionState {
        self.state.mock_enabled = enabled;
        if enabled {
            self.device = None;
            self.state = ConnectionState {
                connected: true,
                mode: "mock".into(),
                product_name: "AULA HERO 68 Air (Mô phỏng)".into(),
                vid: Some("372E".into()),
                pid: Some("103E".into()),
                mock_enabled: true,
                info: DeviceInfo {
                    uuid_hex: "12000000000A".into(),
                    fw_version: "v1.23 (Demo)".into(),
                    battery_percent: 90,
                    ..DeviceInfo::default()
                },
            };
            self.push_log("INFO", "Đã bật chế độ mô phỏng", None);
        } else {
            self.scan_and_connect();
        }
        self.get_state()
    }

    pub fn scan_and_connect(&mut self) -> ConnectionState {
        if self.state.mock_enabled {
            return self.get_state();
        }
        self.device = None;
        if self.api.is_none() {
            self.api = HidApi::new().ok();
        }
        let Some(api) = self.api.as_mut() else {
            self.push_log("ERR", "Không khởi tạo được hidapi", None);
            return self.get_state();
        };
        let _ = api.refresh_devices();

        let mut candidates: Vec<(std::ffi::CString, String, crate::constants::DeviceSpec)> = Vec::new();
        for spec in HERO68_DEVICES {
            for info in api.device_list() {
                if info.vendor_id() == spec.vid
                    && info.product_id() == spec.pid
                    && info.usage_page() == spec.usage_page
                    && (info.usage() == spec.usage || info.usage() == 0)
                {
                    let name = info
                        .product_string()
                        .map(|s| s.to_string())
                        .unwrap_or_else(|| spec.name.to_string());
                    candidates.push((info.path().to_owned(), name, spec));
                }
            }
        }

        let mut last_err: Option<String> = None;
        let mut pending_info: Option<String> = None;
        for (path, name, spec) in candidates {
            match api.open_path(&path) {
                Ok(dev) => {
                    if spec.pid == 0x106C {
                        // 8K Wireless Receiver uses 20-byte KBWirelessTransportV3 (0x66) framing!
                        let mut w8k = Wireless8KState::default();
                        let probe = build_report(0x82, 1, 0, 1, 0, &[]);
                        match w8k.exchange(&dev, &probe, 0x82, Some(1), 800) {
                            Ok((Some(_), batt)) => {
                                self.device = Some(dev);
                                self.is_wireless_8k = true;
                                self.w8k = w8k;
                                let mut info = DeviceInfo::default();
                                if let Some((lv, fl)) = batt {
                                    if lv > 0 && lv <= 100 {
                                        info.battery_percent = lv;
                                        info.battery_status = fl;
                                    }
                                }
                                let vid = format!("{:04X}", spec.vid);
                                let pid = format!("{:04X}", spec.pid);
                                self.state = ConnectionState {
                                    connected: true,
                                    mode: spec.mode.into(),
                                    product_name: "AULA HERO 68 HE Air (2.4G 8K)".into(),
                                    vid: Some(vid.clone()),
                                    pid: Some(pid.clone()),
                                    mock_enabled: false,
                                    info,
                                };
                                self.push_log(
                                    "INFO",
                                    format!("Đã kết nối 2.4G 8K ({}:{} | UP=0xFF60 20B 0x66)", vid, pid),
                                    None,
                                );
                                return self.get_state();
                            }
                            Ok((None, _)) => {
                                pending_info = Some(
                                    "Phát hiện đầu thu 8K (372E:106C) nhưng bàn phím chưa phản hồi (hãy bật nguồn phím ở chế độ 2.4G)".into(),
                                );
                                continue;
                            }
                            Err(err) => {
                                last_err = Some(err);
                                continue;
                            }
                        }
                    } else if spec.pid != 0x103E {
                        let probe = build_report(0x82, 1, 0, 1, 0, &[]);
                        if dev.write(&probe).is_err() {
                            continue;
                        }
                        let mut drain = [0u8; REPORT_LENGTH];
                        match dev.read_timeout(&mut drain, 200) {
                            Ok(n) if n >= REPORT_LENGTH && drain[0] == crate::constants::REPORT_ID => {}
                            _ => continue,
                        }
                    }
                    self.device = Some(dev);
                    self.is_wireless_8k = false;
                    self.w8k.reset();
                    let vid = format!("{:04X}", spec.vid);
                    let pid = format!("{:04X}", spec.pid);
                    self.state = ConnectionState {
                        connected: true,
                        mode: spec.mode.into(),
                        product_name: name.clone(),
                        vid: Some(vid.clone()),
                        pid: Some(pid.clone()),
                        mock_enabled: false,
                        info: DeviceInfo::default(),
                    };
                    self.push_log(
                        "INFO",
                        format!("Đã kết nối {} ({}:{} | UP=0xFF60)", name, vid, pid),
                        None,
                    );
                    return self.get_state();
                }
                Err(err) => {
                    last_err = Some(err.to_string());
                }
            }
        }

        if let Some(msg) = pending_info {
            self.push_log("INFO", msg, None);
        }

        if let Some(err) = last_err {
            self.push_log("ERR", format!("Không mở được cổng HID: {}", err), None);
            self.state = ConnectionState {
                connected: false,
                mode: "disconnected".into(),
                product_name: "HERO 68 Air (Lỗi mở cổng HID — hãy đóng AULA Hub)".into(),
                vid: None,
                pid: None,
                mock_enabled: false,
                info: DeviceInfo::default(),
            };
        } else {
            self.state = ConnectionState {
                connected: false,
                mode: "disconnected".into(),
                product_name: "AULA HERO 68 Air (Chưa kết nối)".into(),
                vid: None,
                pid: None,
                mock_enabled: false,
                info: DeviceInfo::default(),
            };
        }
        self.get_state()
    }

    pub fn request(
        &mut self,
        pkt: [u8; REPORT_LENGTH],
        expected_cmd: u8,
        expected_zone: Option<u8>,
        label: &str,
        timeout_ms: u64,
        silent_log: bool,
    ) -> Option<DecodedReport> {
        if !silent_log {
            self.push_log("TX", label, Some(&pkt));
        }
        if self.state.mock_enabled {
            let mut mock = [0u8; REPORT_LENGTH];
            mock[0] = 0x09;
            mock[1] = expected_cmd;
            mock[2] = expected_zone.unwrap_or(pkt[2]);
            return decode_report(&mock);
        }
        let dev = self.device.as_ref()?;

        if self.is_wireless_8k {
            match self.w8k.exchange(dev, &pkt, expected_cmd, expected_zone, timeout_ms) {
                Ok((Some(dec), batt)) => {
                    if let Some((lv, fl)) = batt {
                        if lv > 0 && lv <= 100 {
                            self.state.info.battery_percent = lv;
                            self.state.info.battery_status = fl;
                        }
                    }
                    if !silent_log {
                        self.push_log("RX", format!("{} [OK 8K]", label), Some(&dec.raw));
                    }
                    return Some(dec);
                }
                Ok((None, batt)) => {
                    if let Some((lv, fl)) = batt {
                        if lv > 0 && lv <= 100 {
                            self.state.info.battery_percent = lv;
                            self.state.info.battery_status = fl;
                        }
                    }
                    if !silent_log {
                        self.push_log("ERR", format!("{} hết thời gian chờ 2.4G 8K", label), None);
                    }
                    return None;
                }
                Err(err) => {
                    if !silent_log {
                        self.push_log("ERR", format!("{} lỗi 2.4G 8K: {}", label, err), None);
                    }
                    self.device = None;
                    self.is_wireless_8k = false;
                    self.state.connected = false;
                    self.state.mode = "disconnected".into();
                    return None;
                }
            }
        }

        // Drain stale input reports
        let mut stale = [0u8; REPORT_LENGTH];
        for _ in 0..4 {
            match dev.read_timeout(&mut stale, 1) {
                Ok(n) if n > 0 => continue,
                _ => break,
            }
        }

        if let Err(err) = dev.write(&pkt) {
            if !silent_log {
                self.push_log("ERR", format!("{} ghi lỗi: {}", label, err), None);
            }
            self.device = None;
            self.state.connected = false;
            self.state.mode = "disconnected".into();
            return None;
        }

        let deadline = Instant::now() + Duration::from_millis(timeout_ms);
        let mut buf = [0u8; REPORT_LENGTH];
        while Instant::now() < deadline {
            let rem = deadline
                .saturating_duration_since(Instant::now())
                .as_millis()
                .clamp(5, 80) as i32;
            match dev.read_timeout(&mut buf, rem) {
                Ok(n) if n > 0 => {
                    if let Some(dec) = decode_report(&buf[..n]) {
                        if dec.command == expected_cmd
                            && expected_zone.map_or(true, |z| dec.zone == z)
                        {
                            if !silent_log {
                                self.push_log("RX", format!("{} [OK]", label), Some(&dec.raw));
                            }
                            return Some(dec);
                        }
                    }
                }
                Ok(_) => continue,
                Err(err) => {
                    if !silent_log {
                        self.push_log("ERR", format!("{} đọc lỗi: {}", label, err), None);
                    }
                    self.device = None;
                    self.state.connected = false;
                    self.state.mode = "disconnected".into();
                    return None;
                }
            }
        }
        if !silent_log {
            self.push_log("ERR", format!("{} hết thời gian chờ phản hồi", label), None);
        }
        None
    }

    /// Fire-and-forget atomic multi-packet write for 60 FPS (Wired) / 30 FPS (2.4G 8K) CMD 0x08 SRAM streaming
    pub fn write_live_frame(&mut self, packets64: &[[u8; REPORT_LENGTH]], body: &[u8]) -> (bool, u8) {
        if self.state.mock_enabled {
            self.live_active = true;
            return (true, packets64.len() as u8);
        }
        let Some(dev) = self.device.as_ref() else {
            return (false, 0);
        };
        if self.is_wireless_8k {
            let pkts20 = build_w8k_live_packets(body);
            let count = pkts20.len() as u8;
            for pkt in &pkts20 {
                if dev.write(pkt).is_err() {
                    self.device = None;
                    self.is_wireless_8k = false;
                    self.state.connected = false;
                    self.state.mode = "disconnected".into();
                    self.live_active = false;
                    return (false, 0);
                }
            }
            // Keep 8K receiver EP 0x83 drained (ACK any async battery notices)
            if let Some((lv, fl)) = self.w8k.drain_and_ack(dev, 2) {
                if lv > 0 && lv <= 100 {
                    self.state.info.battery_percent = lv;
                    self.state.info.battery_status = fl;
                }
            }
            self.live_active = true;
            return (true, count);
        }
        for pkt in packets64 {
            if dev.write(pkt).is_err() {
                self.device = None;
                self.state.connected = false;
                self.state.mode = "disconnected".into();
                self.live_active = false;
                return (false, 0);
            }
        }
        self.live_active = true;
        (true, packets64.len() as u8)
    }

    pub fn stop_live_rgb(&mut self) -> bool {
        self.live_active = false;
        if self.state.mock_enabled {
            return true;
        }
        let Some(dev) = self.device.as_ref() else {
            return false;
        };
        let ok = if self.is_wireless_8k {
            dev.write(&build_w8k_live_idle_packet()).is_ok()
        } else {
            dev.write(&build_live_idle_packet()).is_ok()
        };
        std::thread::sleep(Duration::from_millis(8));
        ok
    }

    pub fn read_device_info(&mut self) -> DeviceInfo {
        if self.state.mock_enabled || self.device.is_none() {
            return self.state.info.clone();
        }
        let mut info = self.state.info.clone();

        if let Some(r) = self.request(build_report(0x82, 1, 0, 1, 0, &[]), 0x82, Some(1), "READ_UUID", 500, true) {
            if r.data.len() >= 6 {
                info.uuid_hex = r.data[..6].iter().map(|b| format!("{:02X}", b)).collect();
            }
        }
        if let Some(r) = self.request(build_report(0x82, 2, 0, 1, 0, &[]), 0x82, Some(2), "READ_FW", 500, true) {
            if r.data.len() >= 2 {
                info.fw_version = format!("v{}.{:02x}", r.data[1], r.data[0]);
            }
        }
        if let Some(r) = self.request(build_report(0x82, 6, 0, 1, 0, &[]), 0x82, Some(6), "READ_RT_PREC", 500, true) {
            if let Some(&v) = r.data.first() {
                if v > 0 {
                    info.rt_precision_mm = if v == 5 { 0.005 } else { 0.01 };
                }
            }
        }
        if let Some(r) = self.request(build_report(0x82, 8, 0, 1, 0, &[]), 0x82, Some(8), "READ_DIST_PREC", 500, true) {
            if let Some(&v) = r.data.first() {
                if v > 0 {
                    info.distance_precision_mm = if v == 5 { 0.005 } else { 0.01 };
                }
            }
        }
        if let Some(r) = self.request(build_report(0x90, 0, 0, 1, 0, &[0]), 0x90, Some(0), "READ_SLOT", 500, true) {
            if let Some(&v) = r.data.first() {
                info.active_slot = v;
            }
        }
        if let Some(r) = self.request(build_report(0x84, 0x17, 0, 1, 0, &[0]), 0x84, Some(0x17), "READ_POLLING", 500, true) {
            let idx = r.raw[7] as usize;
            if idx < POLLING_RATES.len() {
                info.polling_rate = POLLING_RATES[idx];
            }
        }
        if let Some(r) = self.request(build_report(0x87, 0, 0, 1, 0, &[0]), 0x87, Some(0), "READ_BATTERY", 500, true) {
            if r.data.len() >= 2 {
                if (r.data[1] & 0x0F) != 0 {
                    info.battery_percent = 100;
                } else if r.data[0] > 0 {
                    info.battery_percent = r.data[0].min(100);
                }
                info.battery_status = r.data[1];
            }
        }
        if let Some(r) = self.request(build_report(0x84, 21, 0, 1, 0, &[]), 0x84, Some(21), "READ_WINLOCK", 500, true) {
            info.win_lock = r.raw[7] != 0;
        }
        if let Some(r) = self.request(build_report(0x84, 17, 0, 1, 0, &[]), 0x84, Some(17), "READ_OS", 500, true) {
            info.is_mac = r.raw[7] != 0;
        }
        if let Some(r) = self.request(build_report(0x84, 19, 0, 1, 0, &[0]), 0x84, Some(19), "READ_SLEEP", 500, true) {
            info.sleep_seconds = ((r.raw[7] as u16) << 8) | (r.raw[8] as u16);
        }
        if let Some(r) = self.request(build_report(0x84, 24, 0, 1, 0, &[0]), 0x84, Some(24), "READ_HALL_DEB", 500, true) {
            info.hall_debounce = r.raw[7] != 0;
        }
        if let Some(r) = self.request(build_report(0x84, 25, 0, 1, 0, &[0]), 0x84, Some(25), "READ_AUTOCAL", 500, true) {
            info.auto_calibration = r.raw[7] != 0;
        }

        self.state.info = info.clone();
        info
    }

    pub fn read_rgb_zone(&mut self, zone: u8) -> Option<RgbZoneConfig> {
        if self.state.mock_enabled {
            return Some(if zone == 1 {
                RgbZoneConfig { mode: 3, mix: true, mix_value: None, rgb: [255, 255, 255], brightness: 16, speed: 2 }
            } else {
                RgbZoneConfig { mode: 3, mix: false, mix_value: None, rgb: [0, 180, 255], brightness: 2, speed: 0 }
            });
        }
        let r = self.request(build_report(0x84, zone, 0, 1, 0, &[]), 0x84, Some(zone), "READ_RGB", 600, true)?;
        let d = &r.raw[7..14];
        Some(RgbZoneConfig {
            mode: d[0],
            mix: d[1] == 7,
            mix_value: if d[1] != 0 && d[1] != 7 { Some(d[1]) } else { None },
            rgb: [d[2], d[3], d[4]],
            brightness: d[5],
            speed: d[6],
        })
    }

    pub fn write_rgb_zone(&mut self, zone: u8, cfg: &RgbZoneConfig) -> bool {
        let pkt = build_rgb_mode_packet(zone, cfg);
        let lbl = format!(
            "SET_{}_RGB m={} br={} sp={}",
            if zone == 1 { "KEYS" } else { "SIDE" },
            cfg.mode,
            cfg.brightness,
            cfg.speed
        );
        self.request(pkt, 0x04, Some(zone), &lbl, 700, false).is_some()
    }

    pub fn read_per_key_colors(&mut self) -> HashMap<String, RgbColor> {
        if self.state.mock_enabled {
            return HERO68_KEYS.iter().map(|k| (k.id.to_string(), [255, 255, 255])).collect();
        }
        let mut out = HashMap::new();
        for chunk in HERO68_KEYS.chunks(11) {
            let mut data = Vec::with_capacity(chunk.len() * 2);
            for k in chunk {
                data.extend_from_slice(&u16be(k.pos as u16));
            }
            if let Some(r) = self.request(build_report(0x86, 0, 0, 1, 0, &data), 0x86, Some(0), "READ_PERKEY", 700, true) {
                out.extend(decode_rgb_colors(&r.data));
            }
        }
        out
    }

    pub fn write_per_key_colors(
        &mut self,
        colors: &HashMap<String, RgbColor>,
        switch_mode: bool,
        brightness: u8,
    ) -> bool {
        let packets = build_per_key_packets(colors);
        let total = packets.len();
        for (i, pkt) in packets.into_iter().enumerate() {
            let silent = i > 0 && i + 1 < total;
            let lbl = format!("WRITE_PERKEY [{}/{}]", i + 1, total);
            if self.request(pkt, 0x06, Some(0), &lbl, 800, silent).is_none() {
                return false;
            }
        }
        if switch_mode {
            let cfg = RgbZoneConfig {
                mode: 19,
                mix: false,
                mix_value: None,
                rgb: [255, 255, 255],
                brightness,
                speed: 0,
            };
            return self.write_rgb_zone(1, &cfg);
        }
        true
    }

    pub fn read_actuation(&mut self) -> Vec<KeyActuationConfig> {
        let p = self.state.info.distance_precision_mm;
        if self.state.mock_enabled {
            return HERO68_KEYS.iter().map(|k| KeyActuationConfig { key_id: k.id.into(), distance_mm: 1.2, global: true }).collect();
        }
        let mut out = Vec::new();
        for chunk in HERO68_KEYS.chunks(11) {
            let mut data = Vec::with_capacity(chunk.len() * 2);
            for k in chunk {
                data.extend_from_slice(&u16be(k.pos as u16));
            }
            if let Some(r) = self.request(build_report(0x93, 0, 0, 1, 0, &data), 0x93, Some(0), "READ_AP", 600, true) {
                out.extend(decode_actuation_records(&r.data, p));
            }
        }
        out
    }

    pub fn write_actuation(&mut self, configs: &[KeyActuationConfig], layer: u8) -> bool {
        let p = self.state.info.distance_precision_mm;
        for pkt in build_actuation_batches(configs, layer, p) {
            if self.request(pkt, 0x13, Some(layer), "WRITE_AP", 700, false).is_none() {
                return false;
            }
        }
        true
    }

    pub fn read_rapid_trigger(&mut self) -> Vec<KeyRapidTriggerConfig> {
        let p = self.state.info.rt_precision_mm;
        if self.state.mock_enabled {
            return HERO68_KEYS.iter().map(|k| KeyRapidTriggerConfig {
                key_id: k.id.into(),
                enabled: matches!(k.id, "KeyW" | "KeyA" | "KeyS" | "KeyD"),
                press_mm: 0.2,
                release_mm: 0.2,
                global: true,
            }).collect();
        }
        let mut out = Vec::new();
        for chunk in HERO68_KEYS.chunks(6) {
            let mut data = Vec::with_capacity(chunk.len() * 2);
            for k in chunk {
                data.extend_from_slice(&u16be(k.pos as u16));
            }
            if let Some(r) = self.request(build_report(0x99, 0, 0, 1, 0, &data), 0x99, Some(0), "READ_RT", 600, true) {
                out.extend(decode_rt_records(&r.data, p));
            }
        }
        out
    }

    pub fn write_rapid_trigger(&mut self, configs: &[KeyRapidTriggerConfig], layer: u8) -> bool {
        let p = self.state.info.rt_precision_mm;
        for pkt in build_rt_batches(configs, layer, p) {
            if self.request(pkt, 0x19, Some(layer), "WRITE_RT", 700, false).is_none() {
                return false;
            }
        }
        true
    }

    pub fn read_deadzone(&mut self) -> Vec<KeyDeadZoneConfig> {
        let p = self.state.info.distance_precision_mm;
        if self.state.mock_enabled {
            return HERO68_KEYS.iter().map(|k| KeyDeadZoneConfig {
                key_id: k.id.into(), top_mm: 0.1, bottom_mm: 0.1, enabled: true, global: true,
            }).collect();
        }
        let mut out = Vec::new();
        for chunk in HERO68_KEYS.chunks(6) {
            let mut data = Vec::with_capacity(chunk.len() * 2);
            for k in chunk {
                data.extend_from_slice(&u16be(k.pos as u16));
            }
            if let Some(r) = self.request(build_report(0x96, 0, 0, 1, 0, &data), 0x96, Some(0), "READ_DZ", 600, true) {
                out.extend(decode_deadzone_records(&r.data, p));
            }
        }
        out
    }

    pub fn write_deadzone(&mut self, configs: &[KeyDeadZoneConfig], layer: u8) -> bool {
        let p = self.state.info.distance_precision_mm;
        for pkt in build_deadzone_batches(configs, layer, p) {
            if self.request(pkt, 0x16, Some(layer), "WRITE_DZ", 700, false).is_none() {
                return false;
            }
        }
        true
    }

    pub fn set_socd(&mut self, layer: u8, key_a: &str, key_b: &str, mode: u8) -> bool {
        let Some(pkt) = build_socd_packet(layer, key_a, key_b, mode) else { return false; };
        self.request(pkt, 0x12, Some(layer), "SET_SOCD", 700, false).is_some()
    }

    pub fn set_mod_tap(&mut self, layer: u8, key_id: &str, tap_code: u32, hold_code: u32, delay_ms: u16) -> bool {
        let Some(pkt) = build_mod_tap_packet(layer, key_id, tap_code, hold_code, delay_ms) else { return false; };
        self.request(pkt, 0x12, Some(layer), "SET_MT", 700, false).is_some()
    }

    pub fn set_toggle(&mut self, layer: u8, key_id: &str, keycode: u32, delay_ms: u16) -> bool {
        let Some(pkt) = build_toggle_packet(layer, key_id, keycode, delay_ms) else { return false; };
        self.request(pkt, 0x12, Some(layer), "SET_TGL", 700, false).is_some()
    }

    pub fn delete_adv(&mut self, layer: u8, key_id: &str) -> bool {
        let Some(pkt) = build_delete_adv_packet(layer, key_id) else { return false; };
        self.request(pkt, 0x12, Some(layer), "DEL_ADV", 700, false).is_some()
    }

    pub fn cal_start(&mut self) -> bool {
        self.request(build_report(0x94, 0, 0, 1, 0, &[]), 0x94, Some(0), "CAL_START", 700, false).is_some()
    }

    pub fn cal_stop(&mut self) -> bool {
        self.request(build_report(0x94, 4, 0, 1, 0, &[]), 0x94, Some(4), "CAL_STOP", 700, false).is_some()
    }

    pub fn cal_ranges(&mut self) -> Vec<CalibrationRangeRecord> {
        let mut out = Vec::new();
        if self.state.mock_enabled {
            return out;
        }
        for chunk in HERO68_KEYS.chunks(9) {
            let mut data = Vec::with_capacity(chunk.len() * 2);
            for k in chunk {
                data.extend_from_slice(&u16be(k.pos as u16));
            }
            if let Some(r) = self.request(build_report(0x94, 5, 0, 1, 0, &data), 0x94, Some(5), "CAL_READ", 500, true) {
                for rec in r.data.chunks_exact(6) {
                    let pos = ((rec[0] as u16) << 8) | (rec[1] as u16);
                    if let Some(id) = key_id_by_pos(pos) {
                        out.push(CalibrationRangeRecord {
                            key_id: id.into(),
                            max_adc: ((rec[2] as u16) << 8) | (rec[3] as u16),
                            min_adc: ((rec[4] as u16) << 8) | (rec[5] as u16),
                        });
                    }
                }
            }
        }
        out
    }

    pub fn write_remap(&mut self, layer: u8, mappings: &[(String, u32)]) -> bool {
        for pkt in build_remap_batches(layer, mappings) {
            if self.request(pkt, 0x03, Some(layer), "WRITE_REMAP", 700, false).is_none() {
                return false;
            }
        }
        true
    }

    pub fn select_slot(&mut self, slot: u8) -> bool {
        let ok = self.request(build_report(0x10, 0, 0, 1, 0, &[slot]), 0x10, Some(0), "SELECT_SLOT", 700, false).is_some();
        if ok {
            self.state.info.active_slot = slot;
        }
        ok
    }

    pub fn read_slot_names(&mut self) -> Vec<String> {
        let mut names = vec!["Slot P1".to_string(), "Slot P2".to_string(), "Slot P3".to_string()];
        if self.state.mock_enabled || self.device.is_none() {
            return names;
        }
        for s in 0..3u8 {
            if let Some(r) = self.request(build_report(0x9A, s, 0, 1, 0, &[]), 0x9A, Some(s), "READ_SLOT_NAME", 400, true) {
                if r.data.len() > 1 {
                    let len = r.data[0] as usize;
                    if len > 0 && len <= 55 && len < r.data.len() {
                        let slice = &r.data[1..1 + len];
                        if !slice.iter().all(|&b| b == 0xFF || b == 0x00) {
                            let clean: String = String::from_utf8_lossy(slice)
                                .chars()
                                .filter(|c| !c.is_control() && *c != '\u{FFFD}')
                                .collect();
                            let trimmed = clean.trim();
                            if !trimmed.is_empty() {
                                names[s as usize] = trimmed.to_string();
                            }
                        }
                    }
                }
            }
        }
        names
    }

    pub fn write_slot_name(&mut self, slot: u8, name: &str) -> bool {
        self.request(build_slot_name_packet(slot, name), 0x1A, Some(slot), "SET_SLOT_NAME", 700, false).is_some()
    }

    pub fn set_polling(&mut self, rate: u32) -> bool {
        let Some(idx) = POLLING_RATES.iter().position(|&r| r == rate) else { return false; };
        let ok = self.request(build_report(0x04, 0x17, 0, 1, 0, &[idx as u8]), 0x04, Some(0x17), "SET_POLLING", 700, false).is_some();
        if ok { self.state.info.polling_rate = rate; }
        ok
    }

    pub fn set_win_lock(&mut self, v: bool) -> bool {
        let ok = self.request(build_report(0x04, 21, 0, 1, 0, &[u8::from(v)]), 0x04, Some(21), "SET_WINLOCK", 700, false).is_some();
        if ok { self.state.info.win_lock = v; }
        ok
    }

    pub fn set_os_mode(&mut self, is_mac: bool) -> bool {
        let ok = self.request(build_report(0x04, 17, 0, 1, 0, &[u8::from(is_mac)]), 0x04, Some(17), "SET_OS", 700, false).is_some();
        if ok { self.state.info.is_mac = is_mac; }
        ok
    }

    pub fn set_sleep(&mut self, secs: u16) -> bool {
        let val = secs.min(3600);
        let ok = self.request(build_report(0x04, 19, 0, 1, 0, &u16be(val)), 0x04, Some(19), "SET_SLEEP", 700, false).is_some();
        if ok { self.state.info.sleep_seconds = val; }
        ok
    }

    pub fn set_hall_debounce(&mut self, v: bool) -> bool {
        let ok = self.request(build_report(0x04, 24, 0, 1, 0, &[u8::from(v)]), 0x04, Some(24), "SET_HALL_DEB", 700, false).is_some();
        if ok { self.state.info.hall_debounce = v; }
        ok
    }

    pub fn set_auto_cal(&mut self, v: bool) -> bool {
        let ok = self.request(build_report(0x04, 25, 0, 1, 0, &[u8::from(v)]), 0x04, Some(25), "SET_AUTOCAL", 700, false).is_some();
        if ok { self.state.info.auto_calibration = v; }
        ok
    }

    pub fn factory_reset(&mut self) -> bool {
        self.request(build_report(0x11, 0, 0, 0, 0, &[0]), 0x11, Some(0), "FACTORY_RESET", 1000, false).is_some()
    }

    pub fn read_full_snapshot(&mut self) -> FullDeviceSnapshot {
        let info = self.read_device_info();
        let keys_rgb = self.read_rgb_zone(1).unwrap_or(RgbZoneConfig {
            mode: 3, mix: true, mix_value: None, rgb: [255, 255, 255], brightness: 16, speed: 2,
        });
        let side_rgb = self.read_rgb_zone(6).unwrap_or(RgbZoneConfig {
            mode: 3, mix: false, mix_value: None, rgb: [0, 180, 255], brightness: 2, speed: 0,
        });
        let per_key_colors = self.read_per_key_colors();
        let actuation = self.read_actuation();
        let rapid_trigger = self.read_rapid_trigger();
        let dead_zone = self.read_deadzone();
        let slot_names = self.read_slot_names();
        FullDeviceSnapshot {
            info,
            keys_rgb,
            side_rgb,
            per_key_colors,
            actuation,
            rapid_trigger,
            dead_zone,
            slot_names,
        }
    }
}

pub fn check_aula_hub_running() -> bool {
    let out = Command::new("tasklist")
        .args(["/NH", "/FO", "CSV"])
        .creation_flags(CREATE_NO_WINDOW)
        .output();
    if let Ok(o) = out {
        let txt = String::from_utf8_lossy(&o.stdout).to_lowercase();
        return txt.contains("aula hub.exe")
            || txt.contains("aulawatcher.exe")
            || txt.contains("aulahub")
            || (txt.contains("aula") && txt.contains("driver"));
    }
    false
}

pub fn close_aula_hub() -> bool {
    for img in [
        "Aula Hub.exe",
        "AulaWatcher.exe",
        "AulaHelper.exe",
        "RgbSyncAgent.exe",
        "AULAHub.exe",
        "AulaHub.exe",
        "AULA_Driver.exe",
    ] {
        let _ = Command::new("taskkill")
            .args(["/IM", img, "/F"])
            .creation_flags(CREATE_NO_WINDOW)
            .output();
    }
    true
}
