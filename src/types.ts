export type RgbColor = [number, number, number];

export interface RgbZoneConfig {
  mode: number;
  mix: boolean;
  mixValue?: number;
  rgb: RgbColor;
  brightness: number;
  speed: number;
}

export interface KeyActuationConfig {
  keyId: string;
  distanceMm: number;
  global: boolean;
}

export interface KeyRapidTriggerConfig {
  keyId: string;
  enabled: boolean;
  pressMm: number;
  releaseMm: number;
  global: boolean;
}

export interface KeyDeadZoneConfig {
  keyId: string;
  topMm: number;
  bottomMm: number;
  enabled: boolean;
  global: boolean;
}

export interface DeviceInfo {
  uuidHex: string;
  fwVersion: string;
  rtPrecisionMm: number;
  distancePrecisionMm: number;
  activeSlot: number;
  pollingRate: number;
  batteryPercent: number;
  batteryStatus: number;
  winLock: boolean;
  isMac: boolean;
  sleepSeconds: number;
  hallDebounce: boolean;
  autoCalibration: boolean;
}

export interface ConnectionState {
  connected: boolean;
  mode: 'usb' | '2.4g' | 'mock' | 'disconnected';
  productName: string;
  vid?: string;
  pid?: string;
  mockEnabled: boolean;
  info: DeviceInfo;
}

export interface FullDeviceSnapshot {
  info: DeviceInfo;
  keysRgb: RgbZoneConfig;
  sideRgb: RgbZoneConfig;
  perKeyColors: Record<string, RgbColor>;
  actuation: KeyActuationConfig[];
  rapidTrigger: KeyRapidTriggerConfig[];
  deadZone: KeyDeadZoneConfig[];
  slotNames: string[];
}

export interface HidLogEntry {
  id: number;
  timestamp: string;
  direction: 'TX' | 'RX' | 'INFO' | 'ERR';
  label: string;
  hex: string;
  length: number;
}

export interface CalibrationRangeRecord {
  keyId: string;
  maxAdc: number;
  minAdc: number;
}

export interface ProfileLightingSettings {
  keyBrightness: number;  // 0..100 (0 = TẮT LED phím)
  keySpeed: number;       // 0..250 (0 = Đứng yên, 100 = 1.0x, 250 = 2.5x)
  sideBrightness: number; // 0..4 (0 = TẮT viền Lightbox, 1..4 = 25%..100%)
  sideSpeed: number;      // 0..4 (0 = Tĩnh, 1..4 = tốc độ hiệu ứng viền)
}

export interface CustomColorPreset {
  id: string;
  name: string;
  colors: Record<string, RgbColor>;
  sideHex: string;
  createdAt: string;
}

export interface PersistedStore {
  minimizeToTray: boolean;
  startWithWindows: boolean;
  favoriteEffects: string[];
  pinnedStaticProfiles: string[];
  customPresets: CustomColorPreset[];
  profileLighting: Record<string, ProfileLightingSettings>;
  lastDynamicEffectId?: string | null;
}

export interface DynamicRuntimeStatus {
  activeEffectId: string | null;
  keyBrightness: number;
  keySpeed: number;
  fps: number;
  packets: number;
  groups: number;
}

export interface LiveFrameEvent {
  rgb: number[]; // Flat 68 * 3 = 204 bytes in HERO68_KEYS order
  fps: number;
  packets: number;
  groups: number;
}

declare global {
  interface Window {
    hero68: {
      getState: () => Promise<ConnectionState>;
      scanDevice: () => Promise<ConnectionState>;
      setMockMode: (on: boolean) => Promise<ConnectionState>;
      getLogs: () => Promise<HidLogEntry[]>;
      clearLogs: () => Promise<boolean>;
      sendRaw: (cmd: number, zone: number, data: number[]) => Promise<{ ok: boolean; hex?: string }>;

      readSnapshot: () => Promise<FullDeviceSnapshot>;
      readInfo: () => Promise<DeviceInfo>;
      writeRgbZone: (zone: 1 | 6, cfg: RgbZoneConfig) => Promise<boolean>;
      writePerKey: (colors: Record<string, RgbColor>, switchMode?: boolean, brightness?: number) => Promise<boolean>;
      readPerKey: () => Promise<Record<string, RgbColor>>;

      startDynamicEffect: (
        effectId: string,
        keyBrightness: number,
        keySpeed: number,
        sideCfg?: RgbZoneConfig | null
      ) => Promise<boolean>;
      updateDynamicParams: (keyBrightness: number, keySpeed: number) => Promise<boolean>;
      stopDynamicEffect: (clearSaved?: boolean) => Promise<boolean>;
      getDynamicStatus: () => Promise<DynamicRuntimeStatus>;
      triggerDynamicKey: (keyId: string) => Promise<void>;
      captureLiveFrame: () => Promise<Record<string, RgbColor>>;

      writeActuation: (list: KeyActuationConfig[], layer?: number) => Promise<boolean>;
      writeRT: (list: KeyRapidTriggerConfig[], layer?: number) => Promise<boolean>;
      writeDeadZone: (list: KeyDeadZoneConfig[], layer?: number) => Promise<boolean>;
      setSocd: (layer: number, keyA: string, keyB: string, mode: number) => Promise<boolean>;
      setModTap: (layer: number, keyId: string, tapCode: number, holdCode: number, delayMs: number) => Promise<boolean>;
      setToggle: (layer: number, keyId: string, keycode: number, delayMs: number) => Promise<boolean>;
      deleteAdv: (layer: number, keyId: string) => Promise<boolean>;
      calStart: () => Promise<boolean>;
      calStop: () => Promise<boolean>;
      calRanges: () => Promise<CalibrationRangeRecord[]>;

      writeRemap: (layer: number, mappings: Array<[string, number]>) => Promise<boolean>;
      selectSlot: (slot: 0 | 1 | 2) => Promise<boolean>;
      writeSlotName: (slot: 0 | 1 | 2, name: string) => Promise<boolean>;

      setPolling: (rate: number) => Promise<boolean>;
      setWinLock: (v: boolean) => Promise<boolean>;
      setOsMode: (isMac: boolean) => Promise<boolean>;
      setSleep: (s: number) => Promise<boolean>;
      setHallDebounce: (v: boolean) => Promise<boolean>;
      setAutoCal: (v: boolean) => Promise<boolean>;
      factoryReset: () => Promise<boolean>;

      checkAulaHub: () => Promise<boolean>;
      closeAulaHub: () => Promise<boolean>;

      getStore: () => Promise<PersistedStore>;
      saveStore: (next: PersistedStore) => Promise<PersistedStore>;
      setAutoStart: (enabled: boolean) => Promise<boolean>;

      minimizeWindow: () => Promise<void>;
      maximizeWindow: () => Promise<void>;
      closeWindow: () => Promise<void>;

      onStateChange: (cb: (state: ConnectionState) => void) => () => void;
      onLog: (cb: (entry: HidLogEntry) => void) => () => void;
      onLiveFrame: (cb: (ev: LiveFrameEvent) => void) => () => void;
    };
  }
}
