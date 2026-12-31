import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';
import type {
  CalibrationRangeRecord,
  ConnectionState,
  DeviceInfo,
  DynamicRuntimeStatus,
  FullDeviceSnapshot,
  HidLogEntry,
  KeyActuationConfig,
  KeyDeadZoneConfig,
  KeyRapidTriggerConfig,
  LiveFrameEvent,
  PersistedStore,
  RgbColor,
  RgbZoneConfig,
} from '../types';

export function installTauriHero68Bridge(): void {
  const api: Window['hero68'] = {
    getState: () => invoke<ConnectionState>('get_state'),
    scanDevice: () => invoke<ConnectionState>('scan_device'),
    setMockMode: (enabled) => invoke<ConnectionState>('set_mock_mode', { enabled }),
    getLogs: () => invoke<HidLogEntry[]>('get_logs'),
    clearLogs: () => invoke<boolean>('clear_logs'),
    sendRaw: (cmd, zone, data) => invoke<{ ok: boolean; hex?: string }>('send_raw', { cmd, zone, data }),

    readSnapshot: () => invoke<FullDeviceSnapshot>('read_snapshot'),
    readInfo: () => invoke<DeviceInfo>('read_info'),
    writeRgbZone: (zone, cfg) => invoke<boolean>('write_rgb_zone', { zone, cfg }),
    writePerKey: (colors, switchMode = true, brightness = 20) =>
      invoke<boolean>('write_per_key', { colors, switchMode, brightness }),
    readPerKey: () => invoke<Record<string, RgbColor>>('read_per_key'),

    startDynamicEffect: (effectId, keyBrightness, keySpeed, sideCfg) =>
      invoke<boolean>('start_dynamic_effect', { effectId, keyBrightness, keySpeed, sideCfg: sideCfg ?? null }),
    updateDynamicParams: (keyBrightness, keySpeed) =>
      invoke<boolean>('update_dynamic_params', { keyBrightness, keySpeed }),
    stopDynamicEffect: (clearSaved = true) =>
      invoke<boolean>('stop_dynamic_effect', { clearSaved }),
    getDynamicStatus: () => invoke<DynamicRuntimeStatus>('get_dynamic_status'),
    triggerDynamicKey: (keyId) => invoke<void>('trigger_dynamic_key', { keyId }),
    captureLiveFrame: () => invoke<Record<string, RgbColor>>('capture_live_frame'),

    writeActuation: (list: KeyActuationConfig[], layer = 0) =>
      invoke<boolean>('write_actuation', { list, layer }),
    writeRT: (list: KeyRapidTriggerConfig[], layer = 0) =>
      invoke<boolean>('write_rt', { list, layer }),
    writeDeadZone: (list: KeyDeadZoneConfig[], layer = 0) =>
      invoke<boolean>('write_dead_zone', { list, layer }),
    setSocd: (layer, keyA, keyB, mode) =>
      invoke<boolean>('set_socd', { layer, keyA, keyB, mode }),
    setModTap: (layer, keyId, tapCode, holdCode, delayMs) =>
      invoke<boolean>('set_mod_tap', { layer, keyId, tapCode, holdCode, delayMs }),
    setToggle: (layer, keyId, keycode, delayMs) =>
      invoke<boolean>('set_toggle', { layer, keyId, keycode, delayMs }),
    deleteAdv: (layer, keyId) => invoke<boolean>('delete_adv', { layer, keyId }),
    calStart: () => invoke<boolean>('cal_start'),
    calStop: () => invoke<boolean>('cal_stop'),
    calRanges: () => invoke<CalibrationRangeRecord[]>('cal_ranges'),

    writeRemap: (layer, mappings) => invoke<boolean>('write_remap', { layer, mappings }),
    selectSlot: (slot) => invoke<boolean>('select_slot', { slot }),
    writeSlotName: (slot, name) => invoke<boolean>('write_slot_name', { slot, name }),

    setPolling: (rate) => invoke<boolean>('set_polling', { rate }),
    setWinLock: (v) => invoke<boolean>('set_win_lock', { v }),
    setOsMode: (isMac) => invoke<boolean>('set_os_mode', { isMac }),
    setSleep: (s) => invoke<boolean>('set_sleep', { s }),
    setHallDebounce: (v) => invoke<boolean>('set_hall_debounce', { v }),
    setAutoCal: (v) => invoke<boolean>('set_auto_cal', { v }),
    factoryReset: () => invoke<boolean>('factory_reset'),

    checkAulaHub: () => invoke<boolean>('check_aula_hub'),
    closeAulaHub: () => invoke<boolean>('close_aula_hub_cmd'),

    getStore: () => invoke<PersistedStore>('get_store'),
    saveStore: (next) => invoke<PersistedStore>('save_store', { next }),
    setAutoStart: (enabled) => invoke<boolean>('set_auto_start', { enabled }),

    minimizeWindow: () => getCurrentWindow().minimize(),
    maximizeWindow: () => getCurrentWindow().toggleMaximize(),
    closeWindow: () => getCurrentWindow().close(),

    onStateChange: (cb) => {
      let unlisten: (() => void) | null = null;
      let disposed = false;
      void listen<ConnectionState>('hid:state', (e) => cb(e.payload)).then((fn) => {
        if (disposed) fn();
        else unlisten = fn;
      });
      return () => {
        disposed = true;
        unlisten?.();
      };
    },
    onLog: (cb) => {
      let unlisten: (() => void) | null = null;
      let disposed = false;
      void listen<HidLogEntry>('hid:log', (e) => cb(e.payload)).then((fn) => {
        if (disposed) fn();
        else unlisten = fn;
      });
      return () => {
        disposed = true;
        unlisten?.();
      };
    },
    onLiveFrame: (cb) => {
      let unlisten: (() => void) | null = null;
      let disposed = false;
      void listen<LiveFrameEvent>('live:frame', (e) => cb(e.payload)).then((fn) => {
        if (disposed) fn();
        else unlisten = fn;
      });
      return () => {
        disposed = true;
        unlisten?.();
      };
    },
  };

  window.hero68 = api;
}
