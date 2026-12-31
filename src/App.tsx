import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { KeyboardCanvas } from './components/KeyboardCanvas';
import { Sidebar, TabId } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { AdvancedKeysTab } from './components/tabs/AdvancedKeysTab';
import { HidDebuggerTab } from './components/tabs/HidDebuggerTab';
import { LedSubTab, LightingTab } from './components/tabs/LightingTab';
import { MagneticTab } from './components/tabs/MagneticTab';
import { RemapTab } from './components/tabs/RemapTab';
import { SettingsTab } from './components/tabs/SettingsTab';
import { FlatButton } from './components/ui/FlatPrimitives';
import { HERO68_KEYS, hexToRgb, rgbToHex } from './data/hero68Layout';
import { HERO68_DYNAMIC_EFFECTS } from './services/hero68DynamicEffects';
import { HERO68_STATIC_PROFILES } from './services/hero68StaticProfiles';
import {
  ConnectionState,
  CustomColorPreset,
  HidLogEntry,
  KeyActuationConfig,
  KeyDeadZoneConfig,
  KeyRapidTriggerConfig,
  PersistedStore,
  ProfileLightingSettings,
  RgbColor,
  RgbZoneConfig,
} from './types';

function scaleHwBrightness(rgb: RgbColor, hwBr20: number): RgbColor {
  const b = Math.max(0, Math.min(20, Math.round(hwBr20)));
  if (b === 0) return [0, 0, 0];
  return [
    Math.floor((rgb[0] * b) / 20),
    Math.floor((rgb[1] * b) / 20),
    Math.floor((rgb[2] * b) / 20),
  ];
}

function scaleMapBrightness(map: Record<string, RgbColor>, hwBr20: number): Record<string, RgbColor> {
  const out: Record<string, RgbColor> = {};
  for (const k of HERO68_KEYS) {
    out[k.id] = scaleHwBrightness(map[k.id] ?? [0, 0, 0], hwBr20);
  }
  return out;
}

function hsvToRgb(h: number, s: number, v: number): RgbColor {
  const hh = ((h % 360) + 360) % 360;
  const c = v * s;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = v - c;
  const [r, g, b] =
    hh < 60 ? [c, x, 0] : hh < 120 ? [x, c, 0] : hh < 180 ? [0, c, x] : hh < 240 ? [0, x, c] : hh < 300 ? [x, 0, c] : [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

function defaultSettingsForDynamic(id: string | null): ProfileLightingSettings {
  const eff = id ? HERO68_DYNAMIC_EFFECTS.find((e) => e.id === id) : undefined;
  return {
    keyBrightness: 85,
    keySpeed: 100,
    sideBrightness: eff?.defaultSideBrightness ?? 2,
    sideSpeed: eff?.defaultSideSpeed ?? 2,
  };
}

function defaultSettingsForStatic(id?: string | null): ProfileLightingSettings {
  const stat = id ? HERO68_STATIC_PROFILES.find((p) => p.id === id) : undefined;
  return {
    keyBrightness: stat?.defaultKeyBrightness ?? 75,
    keySpeed: 0,
    sideBrightness: stat?.defaultSideBrightness ?? 2,
    sideSpeed: 0,
  };
}

function buildSideZoneConfig(
  sideHex: string,
  sideAnimMode: 1 | 2 | 4 | 5,
  sideMix: boolean,
  settings: ProfileLightingSettings
): RgbZoneConfig {
  const rgb = hexToRgb(sideHex);
  if (settings.sideBrightness <= 0) {
    return { mode: 0, mix: false, rgb, brightness: 0, speed: 0 };
  }
  if (settings.sideSpeed <= 0) {
    return { mode: 3, mix: false, rgb, brightness: settings.sideBrightness, speed: 0 };
  }
  return {
    mode: sideAnimMode,
    mix: sideMix || sideAnimMode === 2,
    rgb,
    brightness: settings.sideBrightness,
    speed: settings.sideSpeed,
  };
}

export const App: React.FC = () => {
  const [tab, setTab] = useState<TabId>('lighting');
  const [ledSubTab, setLedSubTab] = useState<LedSubTab>('dynamic');
  const [conn, setConn] = useState<ConnectionState>({
    connected: false,
    mode: 'disconnected',
    productName: 'AULA HERO 68 Air',
    mockEnabled: false,
    info: {
      uuidHex: '',
      fwVersion: '',
      rtPrecisionMm: 0.005,
      distancePrecisionMm: 0.005,
      activeSlot: 0,
      pollingRate: 8000,
      batteryPercent: 100,
      batteryStatus: 0,
      winLock: false,
      isMac: false,
      sleepSeconds: 120,
      hallDebounce: false,
      autoCalibration: true,
    },
  });
  const [store, setStore] = useState<PersistedStore | null>(null);
  const [logs, setLogs] = useState<HidLogEntry[]>([]);
  const [toast, setToast] = useState('');
  const [aulaHubRunning, setAulaHubRunning] = useState(false);

  const [keysRgb, setKeysRgb] = useState<RgbZoneConfig>({ mode: 3, mix: true, rgb: [255, 255, 255], brightness: 16, speed: 2 });
  const [sideRgb, setSideRgb] = useState<RgbZoneConfig>({ mode: 3, mix: false, rgb: [0, 180, 255], brightness: 2, speed: 0 });
  const [perKeyColors, setPerKeyColors] = useState<Record<string, RgbColor>>(() => ({ ...HERO68_STATIC_PROFILES[0].colors }));
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set(['KeyW']));

  const [activeEffectId, setActiveEffectId] = useState<string | null>(null);
  const [activeStaticId, setActiveStaticId] = useState<string | null>(null);
  const [manualStaticSettings, setManualStaticSettings] = useState<ProfileLightingSettings>(() => defaultSettingsForStatic());
  const [defaultAnimPhase, setDefaultAnimPhase] = useState(0);

  const [actuation, setActuation] = useState<Record<string, KeyActuationConfig>>({});
  const [rapidTrigger, setRapidTrigger] = useState<Record<string, KeyRapidTriggerConfig>>({});
  const [deadZone, setDeadZone] = useState<Record<string, KeyDeadZoneConfig>>({});
  const [slotNames, setSlotNames] = useState<string[]>(['Slot P1', 'Slot P2', 'Slot P3']);

  const connRef = useRef(conn);
  const sideDebounceRef = useRef<number | null>(null);
  const keyDebounceRef = useRef<number | null>(null);
  connRef.current = conn;

  const activeProfileKey = useMemo(() => {
    if (ledSubTab === 'dynamic') return activeEffectId ? `dyn:${activeEffectId}` : null;
    if (ledSubTab === 'static') return activeStaticId ? `stat:${activeStaticId}` : null;
    return null;
  }, [ledSubTab, activeEffectId, activeStaticId]);

  const activeProfileSettings = useMemo<ProfileLightingSettings>(() => {
    if (ledSubTab === 'dynamic') {
      const def = defaultSettingsForDynamic(activeEffectId);
      if (!activeEffectId || !store) return def;
      return store.profileLighting[`dyn:${activeEffectId}`] ?? def;
    }
    if (ledSubTab === 'static') {
      if (!activeStaticId || !store) return manualStaticSettings;
      return store.profileLighting[`stat:${activeStaticId}`] ?? defaultSettingsForStatic(activeStaticId);
    }
    return defaultSettingsForStatic();
  }, [ledSubTab, activeEffectId, activeStaticId, store, manualStaticSettings]);

  const runningDynSettings = useMemo<ProfileLightingSettings>(() => {
    const def = defaultSettingsForDynamic(activeEffectId);
    if (!activeEffectId || !store) return def;
    return store.profileLighting[`dyn:${activeEffectId}`] ?? def;
  }, [activeEffectId, store]);

  const hasCustomProfileSettings = Boolean(activeProfileKey && store?.profileLighting[activeProfileKey]);

  const activeProfileName = useMemo(() => {
    if (ledSubTab === 'dynamic') {
      return activeEffectId ? HERO68_DYNAMIC_EFFECTS.find((e) => e.id === activeEffectId)?.name ?? null : null;
    }
    if (ledSubTab === 'static') {
      if (!activeStaticId) return null;
      return (
        HERO68_STATIC_PROFILES.find((p) => p.id === activeStaticId)?.name ??
        store?.customPresets.find((c) => c.id === activeStaticId)?.name ??
        null
      );
    }
    return null;
  }, [ledSubTab, activeEffectId, activeStaticId, store]);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? '' : cur)), 3000);
  }, []);

  const syncFromDevice = useCallback(async () => {
    try {
      const snap = await window.hero68.readSnapshot();
      setConn((prev) => ({ ...prev, info: snap.info }));
      setKeysRgb(snap.keysRgb);
      setSideRgb(snap.sideRgb);
      if (Object.keys(snap.perKeyColors).length > 0) setPerKeyColors(snap.perKeyColors);
      setActuation(Object.fromEntries(snap.actuation.map((a) => [a.keyId, a])));
      setRapidTrigger(Object.fromEntries(snap.rapidTrigger.map((r) => [r.keyId, r])));
      setDeadZone(Object.fromEntries(snap.deadZone.map((d) => [d.keyId, d])));
      if (snap.slotNames.length === 3) setSlotNames(snap.slotNames);
      notify(`Đã đồng bộ HERO 68 Air (${snap.info.fwVersion || 'OK'} • Pin ${snap.info.batteryPercent}%)`);
    } catch {
      notify('Chưa đọc được trạng thái từ bàn phím');
    }
  }, [notify]);

  useEffect(() => {
    // Re-attach cleanly to Rust backend state (including any 60 FPS dynamic effect running in tray!)
    void Promise.all([
      window.hero68.getState(),
      window.hero68.getStore(),
      window.hero68.getDynamicStatus(),
      window.hero68.getLogs(),
    ]).then(([st, loadedStore, dynStatus, loadedLogs]) => {
      setConn(st);
      setStore(loadedStore);
      setLogs(loadedLogs);
      if (dynStatus.activeEffectId) {
        setActiveEffectId(dynStatus.activeEffectId);
      }
      if (st.connected) void syncFromDevice();
    });

    const offS = window.hero68.onStateChange((st) => {
      const wasConnected = connRef.current.connected;
      setConn(st);
      if (!wasConnected && st.connected && !st.mockEnabled) {
        void syncFromDevice();
      }
    });
    const offL = window.hero68.onLog((entry) => setLogs((prev) => [entry, ...prev].slice(0, 250)));

    const checkHub = () => {
      if (connRef.current.connected || connRef.current.mockEnabled) {
        setAulaHubRunning(false);
        return;
      }
      void window.hero68.checkAulaHub().then(setAulaHubRunning);
    };
    checkHub();
    const timer = window.setInterval(checkHub, 8000);

    return () => {
      offS();
      offL();
      window.clearInterval(timer);
      if (sideDebounceRef.current !== null) window.clearTimeout(sideDebounceRef.current);
      if (keyDebounceRef.current !== null) window.clearTimeout(keyDebounceRef.current);
    };
  }, [syncFromDevice]);

  // Lightweight preview clock ONLY when viewing Onboard animated modes (2..18)
  useEffect(() => {
    if (tab !== 'lighting' || activeEffectId || ledSubTab !== 'default') return;
    if (keysRgb.mode === 0 || keysRgb.mode === 1 || keysRgb.mode === 19 || keysRgb.brightness === 0) return;
    const speedFactor = 0.4 + keysRgb.speed * 0.35;
    const id = window.setInterval(() => {
      if (!document.hidden) setDefaultAnimPhase((p) => (p + 0.08 * speedFactor) % 1000);
    }, 90);
    return () => window.clearInterval(id);
  }, [tab, activeEffectId, ledSubTab, keysRgb.mode, keysRgb.speed, keysRgb.brightness]);

  const updateStore = useCallback((next: PersistedStore) => {
    setStore(next);
    void window.hero68.saveStore(next);
  }, []);

  const stopDynamic = useCallback(async () => {
    setActiveEffectId(null);
    await window.hero68.stopDynamicEffect(true);
  }, []);

  const pushSideDebounced = useCallback((cfg: RgbZoneConfig) => {
    setSideRgb(cfg);
    if (!connRef.current.connected && !connRef.current.mockEnabled) return;
    if (sideDebounceRef.current !== null) window.clearTimeout(sideDebounceRef.current);
    sideDebounceRef.current = window.setTimeout(() => {
      sideDebounceRef.current = null;
      void window.hero68.writeRgbZone(6, cfg);
    }, 70);
  }, []);

  const pushStaticKeyBrightnessDebounced = useCallback((keyBrightness: number) => {
    const hwBr = Math.round((keyBrightness / 100) * 20);
    const nextKeys: RgbZoneConfig =
      hwBr <= 0
        ? { mode: 0, mix: false, rgb: [0, 0, 0], brightness: 0, speed: 0 }
        : { mode: 19, mix: false, rgb: [255, 255, 255], brightness: hwBr, speed: 0 };
    setKeysRgb(nextKeys);
    if (!connRef.current.connected && !connRef.current.mockEnabled) return;
    if (keyDebounceRef.current !== null) window.clearTimeout(keyDebounceRef.current);
    keyDebounceRef.current = window.setTimeout(() => {
      keyDebounceRef.current = null;
      void window.hero68.writeRgbZone(1, nextKeys);
    }, 70);
  }, []);

  const handleChangeActiveSettings = useCallback(
    (patch: Partial<ProfileLightingSettings>) => {
      if (!store) return;
      const merged: ProfileLightingSettings = { ...activeProfileSettings, ...patch };

      if (activeProfileKey) {
        updateStore({
          ...store,
          profileLighting: { ...store.profileLighting, [activeProfileKey]: merged },
        });
      } else if (ledSubTab === 'static') {
        setManualStaticSettings(merged);
      }

      // Instant native Rust 60 FPS parameter update for active dynamic effect!
      if (ledSubTab === 'dynamic' && activeEffectId && (patch.keyBrightness !== undefined || patch.keySpeed !== undefined)) {
        void window.hero68.updateDynamicParams(merged.keyBrightness, merged.keySpeed);
      }

      if (patch.sideBrightness !== undefined || patch.sideSpeed !== undefined) {
        if (ledSubTab === 'dynamic' && activeEffectId) {
          const eff = HERO68_DYNAMIC_EFFECTS.find((e) => e.id === activeEffectId);
          if (eff) {
            pushSideDebounced(buildSideZoneConfig(eff.sideHex, eff.sideAnimMode, Boolean(eff.sideMix), merged));
          }
        } else if (ledSubTab === 'static') {
          const stat = activeStaticId ? HERO68_STATIC_PROFILES.find((p) => p.id === activeStaticId) : undefined;
          const custom = activeStaticId ? store.customPresets.find((c) => c.id === activeStaticId) : undefined;
          const sideHex = stat?.sideHex ?? custom?.sideHex ?? rgbToHex(sideRgb.rgb);
          const animMode = stat?.sideAnimMode ?? 4;
          pushSideDebounced(buildSideZoneConfig(sideHex, animMode, animMode === 2, merged));
        }
      }

      if (ledSubTab === 'static' && patch.keyBrightness !== undefined && !activeEffectId) {
        pushStaticKeyBrightnessDebounced(merged.keyBrightness);
      }
    },
    [
      store,
      activeProfileSettings,
      activeProfileKey,
      ledSubTab,
      activeEffectId,
      activeStaticId,
      sideRgb.rgb,
      updateStore,
      pushSideDebounced,
      pushStaticKeyBrightnessDebounced,
    ]
  );

  const handleResetActiveSettings = useCallback(() => {
    if (!store || !activeProfileKey) return;
    const nextMap = { ...store.profileLighting };
    delete nextMap[activeProfileKey];
    updateStore({ ...store, profileLighting: nextMap });

    if (ledSubTab === 'dynamic' && activeEffectId) {
      const def = defaultSettingsForDynamic(activeEffectId);
      void window.hero68.updateDynamicParams(def.keyBrightness, def.keySpeed);
      const eff = HERO68_DYNAMIC_EFFECTS.find((e) => e.id === activeEffectId);
      if (eff) pushSideDebounced(buildSideZoneConfig(eff.sideHex, eff.sideAnimMode, Boolean(eff.sideMix), def));
    } else if (ledSubTab === 'static' && activeStaticId) {
      const def = defaultSettingsForStatic(activeStaticId);
      const stat = HERO68_STATIC_PROFILES.find((p) => p.id === activeStaticId);
      const custom = store.customPresets.find((c) => c.id === activeStaticId);
      const sideHex = stat?.sideHex ?? custom?.sideHex ?? rgbToHex(sideRgb.rgb);
      const animMode = stat?.sideAnimMode ?? 4;
      pushSideDebounced(buildSideZoneConfig(sideHex, animMode, animMode === 2, def));
      if (!activeEffectId) pushStaticKeyBrightnessDebounced(def.keyBrightness);
    }
    notify('Đã đặt lại độ sáng & tốc độ mặc định cho profile này');
  }, [
    store,
    activeProfileKey,
    ledSubTab,
    activeEffectId,
    activeStaticId,
    sideRgb.rgb,
    updateStore,
    pushSideDebounced,
    pushStaticKeyBrightnessDebounced,
    notify,
  ]);

  // Static/onboard fallback colors (note: when activeEffectId != null, KeyboardCanvas draws Rust's 204B live stream directly via ref with 0 React re-renders!)
  const canvasColors = useMemo(() => {
    if (tab === 'lighting' && ledSubTab === 'static') {
      const hwBr = Math.round((activeProfileSettings.keyBrightness / 100) * 20);
      return scaleMapBrightness(perKeyColors, hwBr);
    }
    if (tab === 'lighting' && keysRgb.mode === 19) {
      return scaleMapBrightness(perKeyColors, keysRgb.brightness);
    }
    if (tab === 'lighting' && (keysRgb.mode === 0 || keysRgb.brightness === 0)) {
      return Object.fromEntries(HERO68_KEYS.map((k) => [k.id, [0, 0, 0] as RgbColor]));
    }
    if (tab === 'lighting' && keysRgb.mode === 1) {
      return Object.fromEntries(
        HERO68_KEYS.map((k) => {
          const base = keysRgb.mix ? hsvToRgb((k.x / 16) * 320, 0.9, 1) : keysRgb.rgb;
          return [k.id, scaleHwBrightness(base, keysRgb.brightness)];
        })
      );
    }
    if (tab === 'lighting' && keysRgb.mode === 2) {
      const pulse = 0.2 + 0.8 * (Math.sin(defaultAnimPhase * 2.4) * 0.5 + 0.5);
      const base = keysRgb.mix ? hsvToRgb(defaultAnimPhase * 30, 0.9, 1) : keysRgb.rgb;
      const c = scaleHwBrightness(
        [Math.round(base[0] * pulse), Math.round(base[1] * pulse), Math.round(base[2] * pulse)],
        keysRgb.brightness
      );
      return Object.fromEntries(HERO68_KEYS.map((k) => [k.id, c]));
    }
    if (tab === 'lighting') {
      return Object.fromEntries(
        HERO68_KEYS.map((k) => {
          const hue = (defaultAnimPhase * 90 + (k.x / 16) * 300 + k.row * 18) % 360;
          const base = keysRgb.mix || [3, 15, 16].includes(keysRgb.mode) ? hsvToRgb(hue, 0.9, 1) : keysRgb.rgb;
          const wave = keysRgb.mix || [3, 15, 16].includes(keysRgb.mode) ? 1 : 0.35 + 0.65 * (Math.sin(defaultAnimPhase * 3 + k.x * 0.6) * 0.5 + 0.5);
          return [
            k.id,
            scaleHwBrightness(
              [Math.round(base[0] * wave), Math.round(base[1] * wave), Math.round(base[2] * wave)],
              keysRgb.brightness
            ),
          ];
        })
      );
    }
    return scaleMapBrightness(perKeyColors, keysRgb.brightness);
  }, [tab, ledSubTab, activeProfileSettings.keyBrightness, perKeyColors, keysRgb, defaultAnimPhase]);

  const sideStatusText = useMemo(() => {
    if (sideRgb.mode === 0 || sideRgb.brightness === 0) return 'Viền: TẮT';
    if (sideRgb.mode === 3) return `Viền: Tĩnh ${sideRgb.brightness * 25}%`;
    return `Viền: M${sideRgb.mode} ${sideRgb.brightness * 25}% (Sp ${sideRgb.speed})`;
  }, [sideRgb.mode, sideRgb.brightness, sideRgb.speed]);

  const livePrefix = useMemo(() => {
    if (!activeEffectId) return undefined;
    const kbText =
      runningDynSettings.keyBrightness === 0
        ? 'Phím: TẮT'
        : `Phím: ${runningDynSettings.keyBrightness}%${runningDynSettings.keySpeed === 0 ? ' (DỪNG)' : ` • ${(runningDynSettings.keySpeed / 100).toFixed(1)}×`}`;
    return `${kbText} • ${sideStatusText}`;
  }, [activeEffectId, runningDynSettings, sideStatusText]);

  const syncLabel = useMemo(() => {
    const kbText = keysRgb.mode === 0 || keysRgb.brightness === 0 ? 'Phím: TẮT' : `Mode ${keysRgb.mode} • Phím ${keysRgb.brightness}/20`;
    return `${kbText} • ${sideStatusText}`;
  }, [keysRgb.mode, keysRgb.brightness, sideStatusText]);

  const badges = useMemo(() => {
    if (tab === 'magnetic') {
      return Object.fromEntries(
        HERO68_KEYS.map((k) => {
          const ap = actuation[k.id]?.distanceMm;
          const rt = rapidTrigger[k.id]?.enabled;
          return [k.id, ap !== undefined ? `${ap.toFixed(1)}${rt ? 'R' : ''}` : ''];
        })
      );
    }
    return {};
  }, [tab, actuation, rapidTrigger]);

  const handleSelectKey = useCallback(
    (id: string, additive: boolean) => {
      if (activeEffectId) {
        void window.hero68.triggerDynamicKey(id);
      }
      setSelectedIds((prev) => {
        const next = new Set(additive ? prev : []);
        if (next.has(id) && additive) next.delete(id);
        else next.add(id);
        return next;
      });
    },
    [activeEffectId]
  );

  const handleMarqueeSelect = useCallback((ids: string[], additive: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(additive ? prev : []);
      for (const id of ids) next.add(id);
      return next;
    });
  }, []);

  const handleToggleMock = useCallback(async () => {
    const st = await window.hero68.setMockMode(!connRef.current.mockEnabled);
    setConn(st);
    notify(st.mockEnabled ? 'Đã bật chế độ mô phỏng' : 'Đã quay lại chế độ bàn phím thật');
  }, [notify]);

  const handleScan = useCallback(async () => {
    const st = await window.hero68.scanDevice();
    setConn(st);
    if (st.connected) void syncFromDevice();
    else notify('Chưa thấy HERO 68 Air — hãy cắm cáp USB-C hoặc bộ thu 2.4G');
  }, [syncFromDevice, notify]);

  const handleRefreshSnapshot = useCallback(() => void syncFromDevice(), [syncFromDevice]);
  const handleSelectAll = useCallback(() => setSelectedIds(new Set(HERO68_KEYS.map((k) => k.id))), []);

  if (!store) {
    return <div className="h-screen bg-[var(--bg-base)] text-[var(--text-secondary)] flex items-center justify-center text-[13px]">Đang khởi tạo h68air...</div>;
  }

  return (
    <div className="h-screen flex flex-col bg-[var(--bg-base)] text-[var(--text-primary)] overflow-hidden">
      <TopBar
        conn={conn}
        onToggleMock={handleToggleMock}
        onScan={handleScan}
        onRefreshSnapshot={handleRefreshSnapshot}
      />

      <div className="flex-1 flex min-h-0">
        <Sidebar activeTab={tab} onSelect={setTab} liveActive={activeEffectId !== null} />

        <main className="flex-1 overflow-y-auto p-4 space-y-4">
          {aulaHubRunning && !conn.mockEnabled && (
            <div className="bg-[var(--bg-surface)] border border-[var(--warning)]/60 rounded-[6px] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[12px]">
                <AlertTriangle className="w-4 h-4 text-[var(--warning)] shrink-0" strokeWidth={1.75} />
                <span>Phát hiện <strong>AULA Hub</strong> đang chạy nền — có thể xung đột cổng USB HID với h68air.</span>
              </div>
              <FlatButton
                size="sm"
                variant="primary"
                onClick={async () => {
                  const ok = await window.hero68.closeAulaHub();
                  setAulaHubRunning(false);
                  if (ok) void syncFromDevice();
                  notify(ok ? 'Đã đóng AULA Hub và kết nối lại phím' : 'Hãy đóng AULA Hub thủ công ở khay hệ thống');
                }}
              >
                Đóng AULA Hub
              </FlatButton>
            </div>
          )}

          {tab !== 'debugger' && tab !== 'settings' && (
            <KeyboardCanvas
              keyColors={canvasColors}
              sideRgb={sideRgb}
              selectedIds={selectedIds}
              badges={badges}
              liveActive={activeEffectId !== null}
              livePrefix={tab === 'lighting' ? livePrefix : undefined}
              syncLabel={tab === 'lighting' ? syncLabel : undefined}
              onSelectKey={handleSelectKey}
              onMarqueeSelect={handleMarqueeSelect}
            />
          )}

          {tab === 'lighting' && (
            <LightingTab
              subTab={ledSubTab}
              onChangeSubTab={setLedSubTab}
              keysRgb={keysRgb}
              sideRgb={sideRgb}
              perKeyColors={perKeyColors}
              selectedIds={selectedIds}
              activeEffectId={activeEffectId}
              activeStaticId={activeStaticId}
              activeProfileName={activeProfileName}
              activeProfileSettings={activeProfileSettings}
              hasCustomProfileSettings={hasCustomProfileSettings}
              favoriteEffects={store.favoriteEffects}
              pinnedStaticProfiles={store.pinnedStaticProfiles ?? []}
              customPresets={store.customPresets}
              connected={conn.connected || conn.mockEnabled}
              onChangeKeysRgb={setKeysRgb}
              onChangeSideRgb={setSideRgb}
              onApplyKeysRgb={async () => {
                await stopDynamic();
                setActiveStaticId(null);
                const payload: RgbZoneConfig =
                  keysRgb.brightness === 0 ? { ...keysRgb, mode: 0, brightness: 0 } : keysRgb;
                setKeysRgb(payload);
                const ok = await window.hero68.writeRgbZone(1, payload);
                notify(
                  ok
                    ? payload.brightness === 0
                      ? 'Đã tắt đèn nền 68 phím'
                      : 'Đã áp dụng chế độ đèn nền mặc định xuống HERO 68 Air'
                    : 'Lỗi gửi lệnh đèn nền'
                );
              }}
              onApplySideRgb={async () => {
                const payload: RgbZoneConfig =
                  sideRgb.brightness === 0 ? { ...sideRgb, mode: 0, brightness: 0 } : sideRgb;
                setSideRgb(payload);
                const ok = await window.hero68.writeRgbZone(6, payload);
                notify(
                  ok
                    ? payload.brightness === 0
                      ? 'Đã tắt đèn viền Lightbox'
                      : 'Đã cập nhật đèn Lightbox thành công'
                    : 'Lỗi gửi lệnh Lightbox'
                );
              }}
              onStartDynamic={async (id) => {
                setActiveStaticId(null);
                setActiveEffectId(id);
                const eff = HERO68_DYNAMIC_EFFECTS.find((e) => e.id === id);
                const saved = store.profileLighting[`dyn:${id}`] ?? defaultSettingsForDynamic(id);
                const nextSide = eff
                  ? buildSideZoneConfig(eff.sideHex, eff.sideAnimMode, Boolean(eff.sideMix), saved)
                  : null;
                if (nextSide) setSideRgb(nextSide);
                await window.hero68.startDynamicEffect(id, saved.keyBrightness, saved.keySpeed, nextSide);
                if (eff) notify(`Đang phát Rust 60 FPS: ${eff.name}`);
              }}
              onStopDynamic={async () => {
                await stopDynamic();
                notify('Đã dừng hiệu ứng động và trả về đèn mặc định trên phím');
              }}
              onChangeActiveSettings={handleChangeActiveSettings}
              onResetActiveSettings={handleResetActiveSettings}
              onSaveDynamicFrame={async () => {
                const snap = await window.hero68.captureLiveFrame();
                await stopDynamic();
                setPerKeyColors(snap);
                const ok = await window.hero68.writePerKey(snap, true, 20);
                if (ok) setKeysRgb((k) => ({ ...k, mode: 19, brightness: 20, speed: 0 }));
                notify(ok ? 'Đã lưu khung hình hiện tại vào bộ nhớ phím (Mode 19)' : 'Lỗi lưu khung hình xuống phím');
              }}
              onToggleFavorite={(id) => {
                const cur = store.favoriteEffects ?? [];
                const next = cur.includes(id) ? cur.filter((x) => x !== id) : [id, ...cur];
                updateStore({ ...store, favoriteEffects: next });
              }}
              onTogglePinStatic={(id) => {
                const cur = store.pinnedStaticProfiles ?? [];
                const next = cur.includes(id) ? cur.filter((x) => x !== id) : [id, ...cur];
                updateStore({ ...store, pinnedStaticProfiles: next });
              }}
              onApplyStaticProfile={async (id, name, colors, sideHex) => {
                await stopDynamic();
                setActiveStaticId(id);
                setPerKeyColors(colors);

                const saved = store.profileLighting[`stat:${id}`] ?? defaultSettingsForStatic(id);
                const stat = HERO68_STATIC_PROFILES.find((p) => p.id === id);
                const animMode = stat?.sideAnimMode ?? 4;
                const nextSide = buildSideZoneConfig(sideHex, animMode, animMode === 2, saved);
                setSideRgb(nextSide);

                const hwBr = Math.round((saved.keyBrightness / 100) * 20);
                let okKeys = false;
                if (hwBr <= 0) {
                  await window.hero68.writePerKey(colors, false, 0);
                  const offCfg: RgbZoneConfig = { mode: 0, mix: false, rgb: [0, 0, 0], brightness: 0, speed: 0 };
                  okKeys = await window.hero68.writeRgbZone(1, offCfg);
                  setKeysRgb(offCfg);
                } else {
                  okKeys = await window.hero68.writePerKey(colors, true, hwBr);
                  setKeysRgb({ mode: 19, mix: false, rgb: [255, 255, 255], brightness: hwBr, speed: 0 });
                }
                const okSide = await window.hero68.writeRgbZone(6, nextSide);
                notify(
                  okKeys && okSide
                    ? `Đã áp dụng "${name}" (Phím ${saved.keyBrightness === 0 ? 'TẮT' : `${saved.keyBrightness}%`} • Viền ${saved.sideBrightness === 0 ? 'TẮT' : `${saved.sideBrightness * 25}%`})`
                    : `Đã hiển thị "${name}" (chưa gửi đầy đủ xuống phím)`
                );
              }}
              onUpdatePerKeyColors={(next) => {
                void stopDynamic();
                setActiveStaticId(null);
                setPerKeyColors(next);
              }}
              onSavePerKeyToDevice={async () => {
                await stopDynamic();
                const hwBr = Math.round((activeProfileSettings.keyBrightness / 100) * 20);
                const ok =
                  hwBr <= 0
                    ? (await window.hero68.writePerKey(perKeyColors, false, 0)) &&
                      (await window.hero68.writeRgbZone(1, { mode: 0, mix: false, rgb: [0, 0, 0], brightness: 0, speed: 0 }))
                    : await window.hero68.writePerKey(perKeyColors, true, hwBr);
                if (ok) {
                  setKeysRgb(
                    hwBr <= 0
                      ? { mode: 0, mix: false, rgb: [0, 0, 0], brightness: 0, speed: 0 }
                      : { mode: 19, mix: false, rgb: [255, 255, 255], brightness: hwBr, speed: 0 }
                  );
                }
                notify(ok ? 'Đã ghi màu từng phím vào bộ nhớ HERO 68 Air' : 'Lỗi ghi màu từng phím');
              }}
              onReadPerKeyFromDevice={async () => {
                await stopDynamic();
                const c = await window.hero68.readPerKey();
                if (Object.keys(c).length > 0) {
                  setPerKeyColors(c);
                  notify('Đã đọc lại màu 68 phím từ bộ nhớ phím');
                } else {
                  notify('Không đọc được màu từ phím');
                }
              }}
              onSaveCustomPreset={(name, sideHex) => {
                const cp: CustomColorPreset = {
                  id: `custom_${Date.now()}`,
                  name,
                  colors: { ...perKeyColors },
                  sideHex,
                  createdAt: new Date().toISOString(),
                };
                updateStore({ ...store, customPresets: [cp, ...store.customPresets] });
                notify(`Đã lưu hồ sơ tĩnh "${name}"`);
              }}
              onDeleteCustomPreset={(id) => {
                const nextLighting = { ...store.profileLighting };
                delete nextLighting[`stat:${id}`];
                updateStore({
                  ...store,
                  customPresets: store.customPresets.filter((p) => p.id !== id),
                  pinnedStaticProfiles: (store.pinnedStaticProfiles ?? []).filter((x) => x !== id),
                  profileLighting: nextLighting,
                });
                if (activeStaticId === id) setActiveStaticId(null);
                notify('Đã xóa hồ sơ tự lưu');
              }}
              onSelectAll={handleSelectAll}
            />
          )}

          {tab === 'magnetic' && (
            <MagneticTab
              precisionMm={conn.info.rtPrecisionMm || 0.005}
              selectedIds={selectedIds}
              actuation={actuation}
              rapidTrigger={rapidTrigger}
              deadZone={deadZone}
              onSelectIds={setSelectedIds}
              onSaveActuation={async (list) => {
                const ok = await window.hero68.writeActuation(list, 0);
                if (ok) setActuation((prev) => ({ ...prev, ...Object.fromEntries(list.map((a) => [a.keyId, a])) }));
                notify(ok ? `Đã ghi điểm nhận phím cho ${list.length} phím` : 'Lỗi ghi điểm nhận phím');
              }}
              onSaveRT={async (list) => {
                const ok = await window.hero68.writeRT(list, 0);
                if (ok) setRapidTrigger((prev) => ({ ...prev, ...Object.fromEntries(list.map((r) => [r.keyId, r])) }));
                notify(ok ? `Đã ghi Rapid Trigger cho ${list.length} phím` : 'Lỗi ghi Rapid Trigger');
              }}
              onSaveDeadZone={async (list) => {
                const ok = await window.hero68.writeDeadZone(list, 0);
                if (ok) setDeadZone((prev) => ({ ...prev, ...Object.fromEntries(list.map((d) => [d.keyId, d])) }));
                notify(ok ? `Đã ghi Vùng chết cho ${list.length} phím` : 'Lỗi ghi Vùng chết');
              }}
            />
          )}

          {tab === 'advanced' && <AdvancedKeysTab onNotify={notify} />}
          {tab === 'remap' && <RemapTab selectedIds={selectedIds} onNotify={notify} />}
          {tab === 'settings' && (
            <SettingsTab
              info={conn.info}
              slotNames={slotNames}
              store={store}
              onUpdateStore={updateStore}
              onChangeSlotName={(idx, name) => setSlotNames((prev) => prev.map((v, i) => (i === idx ? name : v)))}
              onRefreshInfo={handleRefreshSnapshot}
              onNotify={notify}
            />
          )}
          {tab === 'debugger' && (
            <HidDebuggerTab
              logs={logs}
              onClearLogs={async () => { await window.hero68.clearLogs(); setLogs([]); }}
            />
          )}
        </main>
      </div>

      {toast && (
        <div className="fixed bottom-4 right-4 px-3.5 py-2 rounded-[4px] bg-[var(--bg-overlay)] border border-[var(--accent-primary)] text-[var(--text-primary)] text-[12px] font-medium flex items-center gap-2 z-50">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)]" />
          {toast}
        </div>
      )}
    </div>
  );
};

export default App;
