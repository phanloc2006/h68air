import React, { useMemo, useState } from 'react';
import {
  Check,
  Download,
  Heart,
  Layers,
  Paintbrush,
  Palette,
  Pin,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Sliders,
  Sparkles,
  Square,
  Sun,
  Trash2,
  Zap,
} from 'lucide-react';
import { HERO68_KEY_RGB_MODES, HERO68_KEYS, HERO68_SIDE_RGB_MODES, hexToRgb, rgbToHex } from '../../data/hero68Layout';
import {
  DYNAMIC_CATEGORIES,
  DynamicCategoryId,
  HERO68_DYNAMIC_EFFECTS,
  Hero68DynamicEngine,
} from '../../services/hero68DynamicEffects';
import {
  HERO68_STATIC_PROFILES,
  STATIC_CATEGORIES,
  StaticCategoryId,
} from '../../services/hero68StaticProfiles';
import { CustomColorPreset, ProfileLightingSettings, RgbColor, RgbZoneConfig } from '../../types';
import { MiniBoardPreview } from '../MiniBoardPreview';
import { FlatButton, FlatToggle, SectionHeader } from '../ui/FlatPrimitives';

export type LedSubTab = 'default' | 'dynamic' | 'static';

interface LightingTabProps {
  subTab: LedSubTab;
  onChangeSubTab: (t: LedSubTab) => void;
  keysRgb: RgbZoneConfig;
  sideRgb: RgbZoneConfig;
  perKeyColors: Record<string, RgbColor>;
  selectedIds: Set<string>;
  activeEffectId: string | null;
  activeStaticId: string | null;
  activeProfileName: string | null;
  activeProfileSettings: ProfileLightingSettings;
  hasCustomProfileSettings: boolean;
  favoriteEffects: string[];
  pinnedStaticProfiles: string[];
  customPresets: CustomColorPreset[];
  connected: boolean;
  onChangeKeysRgb: (next: RgbZoneConfig) => void;
  onChangeSideRgb: (next: RgbZoneConfig) => void;
  onApplyKeysRgb: () => void;
  onApplySideRgb: () => void;
  onStartDynamic: (id: string) => void;
  onStopDynamic: () => void;
  onChangeActiveSettings: (patch: Partial<ProfileLightingSettings>) => void;
  onResetActiveSettings: () => void;
  onSaveDynamicFrame: () => void;
  onToggleFavorite: (id: string) => void;
  onTogglePinStatic: (id: string) => void;
  onApplyStaticProfile: (id: string, name: string, colors: Record<string, RgbColor>, sideHex: string) => void;
  onUpdatePerKeyColors: (next: Record<string, RgbColor>) => void;
  onSavePerKeyToDevice: () => void;
  onReadPerKeyFromDevice: () => void;
  onSaveCustomPreset: (name: string, sideHex: string) => void;
  onDeleteCustomPreset: (id: string) => void;
  onSelectAll: () => void;
}

const ProfileSlidersBar: React.FC<{
  profileLabel: string | null;
  isStatic: boolean;
  settings: ProfileLightingSettings;
  hasCustom: boolean;
  onChange: (patch: Partial<ProfileLightingSettings>) => void;
  onReset: () => void;
  rightActions?: React.ReactNode;
}> = ({ profileLabel, isStatic, settings, hasCustom, onChange, onReset, rightActions }) => {
  return (
    <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[6px] p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[11px]">
          <Sliders className="w-3.5 h-3.5 text-[var(--accent-primary)]" strokeWidth={1.6} />
          <span className="font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
            Tinh chỉnh riêng cho profile:
          </span>
          <span className="px-2 py-0.5 rounded-[3px] bg-[var(--bg-raised)] border border-[var(--border-subtle)] font-semibold text-[var(--text-primary)]">
            {profileLabel ?? (isStatic ? 'Tô màu thủ công' : 'Chưa chọn hiệu ứng động')}
          </span>
          <span className="text-[10px] text-[var(--text-muted)]">(Kéo độ sáng về 0 = TẮT, tốc độ 0 = TĨNH/DỪNG)</span>
        </div>

        <div className="flex items-center gap-1.5">
          {hasCustom && (
            <FlatButton size="sm" variant="ghost" onClick={onReset} title="Đặt lại độ sáng & tốc độ mặc định cho profile này">
              <RotateCcw className="w-3 h-3" strokeWidth={1.6} />
              Đặt lại
            </FlatButton>
          )}
          {rightActions}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-1 border-t border-[var(--border-subtle)]">
        {/* 1. Độ sáng LED phím (0..100%) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--text-secondary)]">Độ sáng LED phím</span>
            <span
              className={`font-mono px-1.5 py-0.5 rounded-[2px] text-[10.5px] ${
                settings.keyBrightness === 0
                  ? 'bg-[var(--danger)]/15 text-[var(--danger)] font-semibold'
                  : 'text-[var(--text-primary)]'
              }`}
            >
              {settings.keyBrightness === 0 ? '0% • TẮT' : `${settings.keyBrightness}%`}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={settings.keyBrightness}
            onChange={(e) => onChange({ keyBrightness: Number(e.target.value) })}
            className="w-full flat-slider"
          />
        </div>

        {/* 2. Tốc độ LED phím (0..2.5x) */}
        <div className={`space-y-1.5 ${isStatic ? 'opacity-40 pointer-events-none' : ''}`}>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--text-secondary)]">Tốc độ LED phím</span>
            <span
              className={`font-mono px-1.5 py-0.5 rounded-[2px] text-[10.5px] ${
                !isStatic && settings.keySpeed === 0
                  ? 'bg-amber-500/15 text-amber-400 font-semibold'
                  : 'text-[var(--text-primary)]'
              }`}
            >
              {isStatic ? 'Tĩnh' : settings.keySpeed === 0 ? '0× • DỪNG' : `${(settings.keySpeed / 100).toFixed(1)}×`}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={250}
            step={10}
            value={isStatic ? 0 : settings.keySpeed}
            onChange={(e) => onChange({ keySpeed: Number(e.target.value) })}
            className="w-full flat-slider"
          />
        </div>

        {/* 3. Độ sáng LED viền / Lightbox (0..4) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--text-secondary)]">Độ sáng viền (Lightbox)</span>
            <span
              className={`font-mono px-1.5 py-0.5 rounded-[2px] text-[10.5px] ${
                settings.sideBrightness === 0
                  ? 'bg-[var(--danger)]/15 text-[var(--danger)] font-semibold'
                  : 'text-[var(--text-primary)]'
              }`}
            >
              {settings.sideBrightness === 0 ? '0% • TẮT' : `${settings.sideBrightness * 25}% (${settings.sideBrightness}/4)`}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={4}
            step={1}
            value={settings.sideBrightness}
            onChange={(e) => onChange({ sideBrightness: Number(e.target.value) })}
            className="w-full flat-slider"
          />
        </div>

        {/* 4. Tốc độ LED viền / Lightbox (0..4) */}
        <div className={`space-y-1.5 ${settings.sideBrightness === 0 ? 'opacity-40 pointer-events-none' : ''}`}>
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-[var(--text-secondary)]">Tốc độ viền (Lightbox)</span>
            <span
              className={`font-mono px-1.5 py-0.5 rounded-[2px] text-[10.5px] ${
                settings.sideBrightness > 0 && settings.sideSpeed === 0
                  ? 'bg-sky-500/15 text-sky-400 font-semibold'
                  : 'text-[var(--text-primary)]'
              }`}
            >
              {settings.sideSpeed === 0 ? '0 • TĨNH' : `Mức ${settings.sideSpeed}/4`}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={4}
            step={1}
            value={settings.sideSpeed}
            onChange={(e) => onChange({ sideSpeed: Number(e.target.value) })}
            className="w-full flat-slider"
          />
        </div>
      </div>
    </section>
  );
};

export const LightingTab: React.FC<LightingTabProps> = React.memo(({
  subTab,
  onChangeSubTab,
  keysRgb,
  sideRgb,
  perKeyColors,
  selectedIds,
  activeEffectId,
  activeStaticId,
  activeProfileName,
  activeProfileSettings,
  hasCustomProfileSettings,
  favoriteEffects,
  pinnedStaticProfiles,
  customPresets,
  connected,
  onChangeKeysRgb,
  onChangeSideRgb,
  onApplyKeysRgb,
  onApplySideRgb,
  onStartDynamic,
  onStopDynamic,
  onChangeActiveSettings,
  onResetActiveSettings,
  onSaveDynamicFrame,
  onToggleFavorite,
  onTogglePinStatic,
  onApplyStaticProfile,
  onUpdatePerKeyColors,
  onSavePerKeyToDevice,
  onReadPerKeyFromDevice,
  onSaveCustomPreset,
  onDeleteCustomPreset,
  onSelectAll,
}) => {
  const [dynQuery, setDynQuery] = useState('');
  const [dynCategory, setDynCategory] = useState<'all' | 'new' | 'fav' | DynamicCategoryId>('all');
  const [statQuery, setStatQuery] = useState('');
  const [statCategory, setStatCategory] = useState<'all' | 'pinned' | 'new' | StaticCategoryId>('all');
  const [paintHex, setPaintHex] = useState('#22C55E');
  const [customSideHex, setCustomSideHex] = useState('#22C55E');
  const [presetName, setPresetName] = useState('');

  const keyModeDef = HERO68_KEY_RGB_MODES.find((m) => m.id === keysRgb.mode) ?? HERO68_KEY_RGB_MODES[1];
  const sideModeDef = HERO68_SIDE_RGB_MODES.find((m) => m.id === sideRgb.mode) ?? HERO68_SIDE_RGB_MODES[1];

  // Memoize one representative frame for each of the 64 dynamic effect thumbnails
  const dynamicPreviews = useMemo(() => {
    const engine = new Hero68DynamicEngine();
    const map: Record<string, Record<string, RgbColor>> = {};
    for (const eff of HERO68_DYNAMIC_EFFECTS) {
      engine.setEffect(eff.id);
      if (eff.reactive) {
        engine.triggerKey('KeyG');
        engine.triggerKey('KeyW');
        engine.triggerKey('KeyD');
      }
      map[eff.id] = engine.renderFrame(eff.id, 1.55, 1.0, 1.0);
    }
    return map;
  }, []);

  const favOrder = useMemo(() => new Map(favoriteEffects.map((id, idx) => [id, idx])), [favoriteEffects]);
  const pinStaticOrder = useMemo(() => new Map(pinnedStaticProfiles.map((id, idx) => [id, idx])), [pinnedStaticProfiles]);

  const filteredDynamic = useMemo(() => {
    const q = dynQuery.trim().toLowerCase();
    const list = HERO68_DYNAMIC_EFFECTS.filter((e) => {
      if (dynCategory === 'fav' && !favOrder.has(e.id)) return false;
      if (dynCategory === 'new' && e.tag !== 'new' && e.tag !== 'upgraded') return false;
      if (dynCategory !== 'all' && dynCategory !== 'fav' && dynCategory !== 'new' && e.category !== dynCategory) return false;
      if (!q) return true;
      return e.name.toLowerCase().includes(q) || e.desc.toLowerCase().includes(q) || e.id.toLowerCase().includes(q);
    });
    // Always float pinned favorite effects to the very top (preserving pin order)
    return [...list].sort((a, b) => {
      const pa = favOrder.has(a.id) ? favOrder.get(a.id)! : Number.MAX_SAFE_INTEGER;
      const pb = favOrder.has(b.id) ? favOrder.get(b.id)! : Number.MAX_SAFE_INTEGER;
      return pa - pb;
    });
  }, [dynQuery, dynCategory, favOrder]);

  const filteredStatic = useMemo(() => {
    const q = statQuery.trim().toLowerCase();
    const list = HERO68_STATIC_PROFILES.filter((p) => {
      if (statCategory === 'pinned' && !pinStaticOrder.has(p.id)) return false;
      if (statCategory === 'new' && !p.isNew) return false;
      if (statCategory !== 'all' && statCategory !== 'pinned' && statCategory !== 'new' && p.category !== statCategory) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q) || p.id.toLowerCase().includes(q);
    });
    // Always float pinned favorite static profiles to the very top (preserving pin order)
    return [...list].sort((a, b) => {
      const pa = pinStaticOrder.has(a.id) ? pinStaticOrder.get(a.id)! : Number.MAX_SAFE_INTEGER;
      const pb = pinStaticOrder.has(b.id) ? pinStaticOrder.get(b.id)! : Number.MAX_SAFE_INTEGER;
      return pa - pb;
    });
  }, [statQuery, statCategory, pinStaticOrder]);

  const sortedCustomPresets = useMemo(() => {
    return [...customPresets].sort((a, b) => {
      const pa = pinStaticOrder.has(a.id) ? pinStaticOrder.get(a.id)! : Number.MAX_SAFE_INTEGER;
      const pb = pinStaticOrder.has(b.id) ? pinStaticOrder.get(b.id)! : Number.MAX_SAFE_INTEGER;
      return pa - pb;
    });
  }, [customPresets, pinStaticOrder]);

  const paintSelected = (hex: string) => {
    const rgb = hexToRgb(hex);
    const targets = selectedIds.size > 0 ? Array.from(selectedIds) : HERO68_KEYS.map((k) => k.id);
    const next = { ...perKeyColors };
    for (const id of targets) next[id] = rgb;
    onUpdatePerKeyColors(next);
  };

  const tabs: { id: LedSubTab; label: string; count?: number; icon: React.ReactNode }[] = [
    { id: 'default', label: 'Mặc định của phím', count: 20, icon: <Layers className="w-3.5 h-3.5" strokeWidth={1.6} /> },
    { id: 'dynamic', label: 'Hiệu ứng động', count: HERO68_DYNAMIC_EFFECTS.length, icon: <Sparkles className="w-3.5 h-3.5" strokeWidth={1.6} /> },
    { id: 'static', label: 'Hiệu ứng tĩnh', count: HERO68_STATIC_PROFILES.length + customPresets.length, icon: <Palette className="w-3.5 h-3.5" strokeWidth={1.6} /> },
  ];

  const activeDynamicDef = activeEffectId ? HERO68_DYNAMIC_EFFECTS.find((e) => e.id === activeEffectId) : null;

  return (
    <div className="space-y-4">
      {/* 3 Underline Sub-Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-0">
        <div className="flex items-center gap-1">
          {tabs.map((t) => {
            const act = subTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeSubTab(t.id)}
                className={`relative flex items-center gap-2 px-4 py-2.5 text-[12px] font-semibold transition-colors cursor-pointer ${
                  act ? 'text-[var(--accent-primary)]' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {t.icon}
                <span>{t.label}</span>
                {t.count !== undefined && (
                  <span
                    className={`px-1.5 py-0.5 rounded-[3px] text-[10px] font-mono ${
                      act ? 'bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]' : 'bg-[var(--bg-raised)] text-[var(--text-muted)]'
                    }`}
                  >
                    {t.count}
                  </span>
                )}
                {t.id === 'dynamic' && activeEffectId && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)] animate-pulse" />
                )}
                {act && <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[var(--accent-primary)]" />}
              </button>
            );
          })}
        </div>

        {activeDynamicDef && (
          <div className="flex items-center gap-2 pb-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-[3px] bg-[var(--accent-primary)]/15 border border-[var(--accent-primary)]/40 text-[var(--accent-primary)] font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)] animate-pulse" />
              Đang phát: {activeDynamicDef.name}
            </span>
            <FlatButton size="sm" variant="secondary" onClick={onStopDynamic}>
              <Square className="w-3 h-3" strokeWidth={1.75} />
              Dừng
            </FlatButton>
          </div>
        )}
      </div>

      {/* TAB 1: MẶC ĐỊNH CỦA PHÍM */}
      {subTab === 'default' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Đèn nền chính (20 chế độ) */}
          <section className="lg:col-span-7 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[6px] p-4 space-y-3.5">
            <SectionHeader
              icon={<Sparkles className="w-3.5 h-3.5" strokeWidth={1.5} />}
              title="Đèn nền 68 phím mặc định (CMD 0x04 / Zone 1)"
              right={
                <FlatButton size="sm" variant="primary" onClick={onApplyKeysRgb}>
                  <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Áp dụng đèn nền
                </FlatButton>
              }
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-h-[225px] overflow-y-auto pr-1">
              {HERO68_KEY_RGB_MODES.map((m) => {
                const act = keysRgb.mode === m.id && !activeEffectId;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeKeysRgb({ ...keysRgb, mode: m.id, brightness: m.id === 0 ? 0 : Math.max(1, keysRgb.brightness) })}
                    className={`px-2 py-1.5 rounded-[3px] border text-[11px] text-left cursor-pointer transition-colors ${
                      act
                        ? 'bg-[var(--bg-overlay)] border-[var(--accent-primary)] text-[var(--accent-primary)] font-semibold'
                        : 'bg-[var(--bg-raised)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <span className="font-mono text-[10px] text-[var(--text-muted)] mr-1">{m.id}.</span>
                    {m.vi}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-[var(--border-subtle)]">
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px]">
                  <span className="text-[var(--text-secondary)]">Độ sáng phím</span>
                  <span className={`font-mono ${keysRgb.brightness === 0 ? 'text-[var(--danger)] font-semibold' : 'text-[var(--text-primary)]'}`}>
                    {keysRgb.brightness === 0 ? '0/20 (TẮT)' : `${keysRgb.brightness}/20`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={20}
                  value={keysRgb.brightness}
                  onChange={(e) => {
                    const br = Number(e.target.value);
                    onChangeKeysRgb({ ...keysRgb, brightness: br, mode: br === 0 ? 0 : keysRgb.mode === 0 ? 1 : keysRgb.mode });
                  }}
                  className="w-full flat-slider"
                />
              </div>

              <div className={`space-y-1.5 ${keyModeDef.supportsSpeed ? '' : 'opacity-40 pointer-events-none'}`}>
                <div className="flex justify-between text-[11px]">
                  <span className="text-[var(--text-secondary)]">Tốc độ phím</span>
                  <span className="font-mono text-[var(--text-primary)]">{keysRgb.speed}/4</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={4}
                  value={keysRgb.speed}
                  onChange={(e) => onChangeKeysRgb({ ...keysRgb, speed: Number(e.target.value) })}
                  className="w-full flat-slider"
                />
              </div>

              <div className={`flex items-center justify-between gap-2 ${keyModeDef.supportsColor ? '' : 'opacity-40 pointer-events-none'}`}>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] cursor-pointer">
                  <input
                    type="color"
                    value={rgbToHex(keysRgb.rgb)}
                    disabled={keysRgb.mix}
                    onChange={(e) => onChangeKeysRgb({ ...keysRgb, rgb: hexToRgb(e.target.value), mix: false })}
                    className="w-7 h-7 rounded-[3px] border border-[var(--border-strong)] bg-transparent cursor-pointer"
                  />
                  <span>Màu</span>
                </label>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] cursor-pointer">
                  <span>Đa sắc</span>
                  <FlatToggle checked={keysRgb.mix} onChange={(v) => onChangeKeysRgb({ ...keysRgb, mix: v })} />
                </label>
              </div>
            </div>
          </section>

          {/* Đèn hộp sáng Lightbox (zone 6) */}
          <section className="lg:col-span-5 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[6px] p-4 space-y-3.5">
            <SectionHeader
              icon={<Sun className="w-3.5 h-3.5" strokeWidth={1.5} />}
              title="Đèn hộp sáng / Lightbox (Zone 6)"
              right={
                <FlatButton size="sm" variant="primary" onClick={onApplySideRgb}>
                  <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
                  Áp dụng Lightbox
                </FlatButton>
              }
            />

            <div className="grid grid-cols-2 gap-1.5">
              {HERO68_SIDE_RGB_MODES.map((m) => {
                const act = sideRgb.mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeSideRgb({ ...sideRgb, mode: m.id, brightness: m.id === 0 ? 0 : Math.max(1, sideRgb.brightness) })}
                    className={`px-2.5 py-2 rounded-[3px] border text-[11px] text-left cursor-pointer transition-colors ${
                      act
                        ? 'bg-[var(--bg-overlay)] border-[var(--accent-primary)] text-[var(--accent-primary)] font-semibold'
                        : 'bg-[var(--bg-raised)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {m.vi}
                  </button>
                );
              })}
            </div>

            <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px]">
                  <span className="text-[var(--text-secondary)]">Độ sáng viền (Lightbox)</span>
                  <span className={`font-mono ${sideRgb.brightness === 0 ? 'text-[var(--danger)] font-semibold' : 'text-[var(--text-primary)]'}`}>
                    {sideRgb.brightness === 0 ? '0% (TẮT)' : `${sideRgb.brightness * 25}% (${sideRgb.brightness}/4)`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={4}
                  value={sideRgb.brightness}
                  onChange={(e) => {
                    const br = Number(e.target.value);
                    onChangeSideRgb({ ...sideRgb, brightness: br, mode: br === 0 ? 0 : sideRgb.mode === 0 ? 3 : sideRgb.mode });
                  }}
                  className="w-full flat-slider"
                />
              </div>

              <div className={`space-y-1.5 ${sideModeDef.supportsSpeed ? '' : 'opacity-40 pointer-events-none'}`}>
                <div className="flex justify-between text-[11px]">
                  <span className="text-[var(--text-secondary)]">Tốc độ viền</span>
                  <span className="font-mono text-[var(--text-primary)]">{sideRgb.speed}/4</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={4}
                  value={sideRgb.speed}
                  onChange={(e) => onChangeSideRgb({ ...sideRgb, speed: Number(e.target.value) })}
                  className="w-full flat-slider"
                />
              </div>

              <div className={`flex items-center justify-between ${sideModeDef.supportsColor ? '' : 'opacity-40 pointer-events-none'}`}>
                <label className="inline-flex items-center gap-2 text-[11px] text-[var(--text-secondary)] cursor-pointer">
                  <input
                    type="color"
                    value={rgbToHex(sideRgb.rgb)}
                    disabled={sideRgb.mix}
                    onChange={(e) => onChangeSideRgb({ ...sideRgb, rgb: hexToRgb(e.target.value), mix: false })}
                    className="w-7 h-7 rounded-[3px] border border-[var(--border-strong)] bg-transparent cursor-pointer"
                  />
                  <span>Màu đơn sắc</span>
                </label>
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] cursor-pointer">
                  <span>Đa sắc (MIX)</span>
                  <FlatToggle checked={sideRgb.mix} onChange={(v) => onChangeSideRgb({ ...sideRgb, mix: v })} />
                </label>
              </div>
            </div>
          </section>

          <section className="lg:col-span-12 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[6px] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-secondary)]">
            <span>
              Các chế độ trên chạy trực tiếp trên chip bàn phím. Khám phá thêm <strong className="text-[var(--text-primary)]">{HERO68_DYNAMIC_EFFECTS.length} hiệu ứng động (9 phong cách)</strong> và <strong className="text-[var(--text-primary)]">{HERO68_STATIC_PROFILES.length} profile tĩnh (gồm 10 mẫu Nhân vật đặc biệt)</strong>:
            </span>
            <div className="flex items-center gap-2">
              <FlatButton size="sm" variant="secondary" onClick={() => onChangeSubTab('dynamic')}>
                Xem {HERO68_DYNAMIC_EFFECTS.length} hiệu ứng động
              </FlatButton>
              <FlatButton size="sm" variant="secondary" onClick={() => onChangeSubTab('static')}>
                Xem {HERO68_STATIC_PROFILES.length} hiệu ứng tĩnh
              </FlatButton>
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: 64 HIỆU ỨNG ĐỘNG (9 PHONG CÁCH) */}
      {subTab === 'dynamic' && (
        <div className="space-y-3.5">
          {/* Per-profile 4-slider panel (Keys + Side Lightbox, 0 = OFF) */}
          <ProfileSlidersBar
            profileLabel={activeDynamicDef?.name ?? null}
            isStatic={false}
            settings={activeProfileSettings}
            hasCustom={hasCustomProfileSettings}
            onChange={onChangeActiveSettings}
            onReset={onResetActiveSettings}
            rightActions={
              <>
                <FlatButton size="sm" variant="secondary" disabled={!activeEffectId} onClick={onSaveDynamicFrame}>
                  <Download className="w-3 h-3" strokeWidth={1.6} />
                  Lưu khung vào phím
                </FlatButton>
                <FlatButton size="sm" variant="danger" disabled={!activeEffectId} onClick={onStopDynamic}>
                  <Square className="w-3 h-3" strokeWidth={1.6} />
                  Dừng
                </FlatButton>
              </>
            }
          />

          {/* Search + 9 Category Filter Pills */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[220px] max-w-[300px]">
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" strokeWidth={1.6} />
                <input
                  type="text"
                  value={dynQuery}
                  onChange={(e) => setDynQuery(e.target.value)}
                  placeholder="Tìm trong 64 hiệu ứng (Kintsugi, Hội An, Snake...)"
                  className="w-full pl-8 pr-3 py-1.5 rounded-[4px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                Hiển thị {filteredDynamic.length}/{HERO68_DYNAMIC_EFFECTS.length} • {connected ? 'Rust 60 FPS • CMD 0x08 • Raw Input toàn hệ thống' : 'Xem trước offline'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all' as const, label: `Tất cả (${HERO68_DYNAMIC_EFFECTS.length})` },
                { id: 'fav' as const, label: `📌 Đã ghim (${favoriteEffects.length})` },
                { id: 'new' as const, label: 'Mới & Nâng cấp (35)' },
                ...DYNAMIC_CATEGORIES,
              ].map((cat) => {
                const act = dynCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setDynCategory(cat.id)}
                    className={`px-2.5 py-1 rounded-[4px] border text-[11px] font-medium cursor-pointer transition-colors ${
                      act
                        ? 'bg-[var(--accent-primary)]/15 border-[var(--accent-primary)] text-[var(--accent-primary)]'
                        : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 64 Dynamic Effect Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {filteredDynamic.map((eff) => {
              const active = activeEffectId === eff.id;
              const isPinned = favOrder.has(eff.id);
              const badgeText = eff.reactive ? 'PHẢN HỒI' : eff.tag === 'new' ? 'MỚI' : eff.tag === 'upgraded' ? 'NÂNG CẤP' : 'ĐỘNG';
              return (
                <div
                  key={eff.id}
                  className={`flex flex-col rounded-[6px] border p-3 gap-2.5 transition-colors ${
                    active
                      ? 'bg-[var(--bg-overlay)] border-[var(--accent-primary)]'
                      : isPinned
                      ? 'bg-[var(--bg-surface)] border-amber-400/45 hover:border-amber-400/75'
                      : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="relative">
                    <MiniBoardPreview
                      colors={dynamicPreviews[eff.id] ?? {}}
                      sideHex={eff.sideHex}
                      sideGradient={eff.sideMix ? 'linear-gradient(90deg,#ef4444,#eab308,#22c55e,#38bdf8,#a855f7,#ec4899)' : undefined}
                      badge={isPinned ? `GHIM • ${badgeText}` : badgeText}
                    />
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onToggleFavorite(eff.id); }}
                      title={isPinned ? 'Bỏ ghim khỏi đầu danh sách' : 'Ghim hiệu ứng lên đầu'}
                      className={`absolute top-2.5 right-1.5 p-1 rounded-[3px] border cursor-pointer transition-colors ${
                        isPinned
                          ? 'bg-amber-400/20 border-amber-400/60 text-amber-400'
                          : 'bg-[#0e0f11]/80 border-white/10 text-[var(--text-muted)] hover:text-amber-400'
                      }`}
                    >
                      <Pin className={`w-3 h-3 ${isPinned ? 'fill-amber-400' : ''}`} strokeWidth={1.7} />
                    </button>
                  </div>

                  <div className="space-y-1 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-[13px] font-semibold text-[var(--text-primary)] leading-snug">{eff.name}</div>
                      {eff.reactive && <Zap className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" strokeWidth={1.75} />}
                    </div>
                    <div className="text-[9.5px] font-mono uppercase tracking-[0.06em] text-[var(--text-muted)]">
                      {eff.id.replace(/_/g, ' ')}
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed line-clamp-2">{eff.desc}</p>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {eff.swatches.map((hex, i) => (
                        <span
                          key={i}
                          title={hex}
                          className="w-3 h-3 rounded-[2px] border border-white/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <span className="text-[10px] font-mono text-[var(--text-muted)]">Z6: {eff.sideHex}</span>
                  </div>

                  <FlatButton
                    size="sm"
                    variant={active ? 'primary' : 'secondary'}
                    className="w-full justify-center"
                    onClick={() => (active ? onStopDynamic() : onStartDynamic(eff.id))}
                  >
                    {active ? (
                      <>
                        <Square className="w-3 h-3" strokeWidth={1.75} />
                        Đang chạy (Bấm dừng)
                      </>
                    ) : (
                      <>
                        <Check className="w-3 h-3" strokeWidth={1.75} />
                        Áp dụng
                      </>
                    )}
                  </FlatButton>
                </div>
              );
            })}
          </div>

          {filteredDynamic.length === 0 && (
            <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[6px] p-8 text-center text-[12px] text-[var(--text-muted)]">
              Không tìm thấy hiệu ứng động nào khớp bộ lọc.
            </div>
          )}
        </div>
      )}

      {/* TAB 3: 45 HIỆU ỨNG TĨNH (7 PHONG CÁCH) + TÔ TAY + PRESET TÙY CHỈNH */}
      {subTab === 'static' && (
        <div className="space-y-3.5">
          {/* Per-profile 4-slider panel for Static Profile (Keys brightness 0=OFF + Side Lightbox brightness 0=OFF & speed 0=Static/1..4=Animated!) */}
          <ProfileSlidersBar
            profileLabel={activeProfileName}
            isStatic={true}
            settings={activeProfileSettings}
            hasCustom={hasCustomProfileSettings}
            onChange={onChangeActiveSettings}
            onReset={onResetActiveSettings}
          />

          {/* Manual paint & save custom preset bar */}
          <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[6px] p-4 space-y-3">
            <SectionHeader
              icon={<Paintbrush className="w-3.5 h-3.5" strokeWidth={1.5} />}
              title="Tô màu tĩnh từng phím & Lưu hồ sơ cá nhân (Lưu cứng Mode 19)"
              right={
                <div className="flex flex-wrap items-center gap-2">
                  <FlatButton size="sm" variant="secondary" onClick={onReadPerKeyFromDevice}>
                    <RefreshCw className="w-3 h-3" strokeWidth={1.5} />
                    Đọc từ phím
                  </FlatButton>
                  <FlatButton size="sm" variant="primary" onClick={onSavePerKeyToDevice}>
                    <Download className="w-3 h-3" strokeWidth={1.75} />
                    Ghi xuống phím (Mode 19)
                  </FlatButton>
                </div>
              }
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] cursor-pointer">
                  <input
                    type="color"
                    value={paintHex}
                    onChange={(e) => setPaintHex(e.target.value)}
                    className="w-7 h-7 rounded-[3px] border border-[var(--border-strong)] bg-transparent cursor-pointer"
                  />
                  <span className="font-mono">{paintHex.toUpperCase()}</span>
                </label>
                <FlatButton size="sm" variant="secondary" onClick={() => paintSelected(paintHex)}>
                  Tô {selectedIds.size > 0 ? `${selectedIds.size} phím chọn` : '68 phím'}
                </FlatButton>
                <FlatButton size="sm" variant="ghost" onClick={onSelectAll}>
                  Chọn tất cả
                </FlatButton>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="Tên hồ sơ tĩnh mới..."
                  className="w-[170px] px-2.5 py-1.5 rounded-[4px] bg-[var(--bg-raised)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
                />
                <input
                  type="color"
                  title="Màu Lightbox cho hồ sơ"
                  value={customSideHex}
                  onChange={(e) => setCustomSideHex(e.target.value)}
                  className="w-7 h-7 rounded-[3px] border border-[var(--border-strong)] bg-transparent cursor-pointer"
                />
                <FlatButton
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const name = presetName.trim();
                    if (!name) return;
                    onSaveCustomPreset(name, customSideHex);
                    setPresetName('');
                  }}
                  disabled={!presetName.trim()}
                >
                  <Save className="w-3 h-3" strokeWidth={1.6} />
                  Lưu mẫu
                </FlatButton>
              </div>
            </div>
          </section>

          {/* Search + 7 Static Category Filter Pills */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative w-full max-w-[300px]">
                <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" strokeWidth={1.6} />
                <input
                  type="text"
                  value={statQuery}
                  onChange={(e) => setStatQuery(e.target.value)}
                  placeholder="Tìm trong 55 hồ sơ tĩnh (Iron Man, Gojo, Batman, Chu Đậu...)"
                  className="w-full pl-8 pr-3 py-1.5 rounded-[4px] bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[12px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
                />
              </div>
              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                Hiển thị {filteredStatic.length}/{HERO68_STATIC_PROFILES.length} • Bấm biểu tượng ghim để đưa yêu thích lên đầu
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all' as const, label: `Tất cả (${HERO68_STATIC_PROFILES.length})` },
                { id: 'pinned' as const, label: `📌 Đã ghim (${pinnedStaticProfiles.length})` },
                { id: 'new' as const, label: `Mới (${HERO68_STATIC_PROFILES.filter((p) => p.isNew).length})` },
                ...STATIC_CATEGORIES,
              ].map((cat) => {
                const act = statCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setStatCategory(cat.id)}
                    className={`px-2.5 py-1 rounded-[4px] border text-[11px] font-medium cursor-pointer transition-colors ${
                      act
                        ? 'bg-[var(--accent-primary)]/15 border-[var(--accent-primary)] text-[var(--accent-primary)]'
                        : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Custom saved static presets */}
          {sortedCustomPresets.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                <Heart className="w-3.5 h-3.5 text-[var(--accent-primary)]" strokeWidth={1.6} />
                Hồ sơ tự lưu ({sortedCustomPresets.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                {sortedCustomPresets.map((cp) => {
                  const active = activeStaticId === cp.id && !activeEffectId;
                  const isPinned = pinStaticOrder.has(cp.id);
                  return (
                    <div
                      key={cp.id}
                      className={`flex flex-col rounded-[6px] border p-3 gap-2.5 ${
                        active
                          ? 'bg-[var(--bg-overlay)] border-[var(--accent-primary)]'
                          : isPinned
                          ? 'bg-[var(--bg-surface)] border-amber-400/45 hover:border-amber-400/75'
                          : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <div className="relative">
                        <MiniBoardPreview colors={cp.colors} sideHex={cp.sideHex} badge={isPinned ? 'GHIM • TỰ LƯU' : 'TỰ LƯU'} />
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); onTogglePinStatic(cp.id); }}
                          title={isPinned ? 'Bỏ ghim' : 'Ghim hồ sơ lên đầu'}
                          className={`absolute top-2.5 right-1.5 p-1 rounded-[3px] border cursor-pointer transition-colors ${
                            isPinned
                              ? 'bg-amber-400/20 border-amber-400/60 text-amber-400'
                              : 'bg-[#0e0f11]/80 border-white/10 text-[var(--text-muted)] hover:text-amber-400'
                          }`}
                        >
                          <Pin className={`w-3 h-3 ${isPinned ? 'fill-amber-400' : ''}`} strokeWidth={1.7} />
                        </button>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-[13px] font-semibold text-[var(--text-primary)] truncate">{cp.name}</div>
                        <button
                          type="button"
                          onClick={() => onDeleteCustomPreset(cp.id)}
                          className="p-1 text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
                          title="Xóa hồ sơ tự lưu"
                        >
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.6} />
                        </button>
                      </div>
                      <FlatButton
                        size="sm"
                        variant={active ? 'primary' : 'secondary'}
                        className="w-full justify-center"
                        onClick={() => onApplyStaticProfile(cp.id, cp.name, cp.colors, cp.sideHex)}
                      >
                        <Check className="w-3 h-3" strokeWidth={1.75} />
                        {active ? 'Đang dùng' : 'Áp dụng'}
                      </FlatButton>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 55 Built-in Static Profiles (Pinned float to top) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {filteredStatic.map((p) => {
              const active = activeStaticId === p.id && !activeEffectId;
              const isPinned = pinStaticOrder.has(p.id);
              const baseBadge = p.isSpecial ? 'ĐẶC BIỆT' : p.isNew ? 'MỚI' : 'TĨNH';
              return (
                <div
                  key={p.id}
                  className={`flex flex-col rounded-[6px] border p-3 gap-2.5 transition-colors ${
                    active
                      ? 'bg-[var(--bg-overlay)] border-[var(--accent-primary)]'
                      : isPinned
                      ? 'bg-[var(--bg-surface)] border-amber-400/45 hover:border-amber-400/75'
                      : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="relative">
                    <MiniBoardPreview
                      colors={p.colors}
                      sideHex={p.sideHex}
                      sideGradient={p.sideGradient}
                      badge={isPinned ? `GHIM • ${baseBadge}` : baseBadge}
                    />
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); onTogglePinStatic(p.id); }}
                      title={isPinned ? 'Bỏ ghim khỏi đầu danh sách' : 'Ghim profile lên đầu'}
                      className={`absolute top-2.5 right-1.5 p-1 rounded-[3px] border cursor-pointer transition-colors ${
                        isPinned
                          ? 'bg-amber-400/20 border-amber-400/60 text-amber-400'
                          : 'bg-[#0e0f11]/80 border-white/10 text-[var(--text-muted)] hover:text-amber-400'
                      }`}
                    >
                      <Pin className={`w-3 h-3 ${isPinned ? 'fill-amber-400' : ''}`} strokeWidth={1.7} />
                    </button>
                  </div>

                  <div className="space-y-1 flex-1">
                    <div className="text-[13px] font-semibold text-[var(--text-primary)] leading-snug">{p.name}</div>
                    <div className="text-[9.5px] font-mono uppercase tracking-[0.06em] text-[var(--text-muted)]">
                      {p.id.replace(/_/g, ' ')}
                    </div>
                    <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed line-clamp-2">{p.desc}</p>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {p.swatches.map((hex, i) => (
                        <span
                          key={i}
                          title={hex}
                          className="w-3 h-3 rounded-[2px] border border-white/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <span className="text-[10px] font-mono text-[var(--text-muted)]">
                      Z6: {p.sideHex}
                    </span>
                  </div>

                  <FlatButton
                    size="sm"
                    variant={active ? 'primary' : 'secondary'}
                    className="w-full justify-center"
                    onClick={() => onApplyStaticProfile(p.id, p.name, p.colors, p.sideHex)}
                  >
                    <Check className="w-3 h-3" strokeWidth={1.75} />
                    {active ? 'Đang dùng' : 'Áp dụng'}
                  </FlatButton>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
});
