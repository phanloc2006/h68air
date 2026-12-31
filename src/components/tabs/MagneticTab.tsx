import React, { useMemo, useState } from 'react';
import { Activity, Check, Gauge, Play, Square } from 'lucide-react';
import { HERO68_KEYS } from '../../data/hero68Layout';
import { CalibrationRangeRecord, KeyActuationConfig, KeyDeadZoneConfig, KeyRapidTriggerConfig } from '../../types';
import { FlatButton, FlatToggle, SectionHeader } from '../ui/FlatPrimitives';

interface MagneticTabProps {
  precisionMm: number;
  selectedIds: Set<string>;
  actuation: Record<string, KeyActuationConfig>;
  rapidTrigger: Record<string, KeyRapidTriggerConfig>;
  deadZone: Record<string, KeyDeadZoneConfig>;
  onSelectIds: (next: Set<string>) => void;
  onSaveActuation: (list: KeyActuationConfig[]) => void;
  onSaveRT: (list: KeyRapidTriggerConfig[]) => void;
  onSaveDeadZone: (list: KeyDeadZoneConfig[]) => void;
}

export const MagneticTab: React.FC<MagneticTabProps> = ({
  precisionMm,
  selectedIds,
  actuation,
  rapidTrigger,
  deadZone,
  onSelectIds,
  onSaveActuation,
  onSaveRT,
  onSaveDeadZone,
}) => {
  const targets = useMemo(() => (selectedIds.size > 0 ? Array.from(selectedIds) : HERO68_KEYS.map((k) => k.id)), [selectedIds]);
  const sampleId = targets[0] ?? 'KeyW';
  const curAp = actuation[sampleId]?.distanceMm ?? 1.2;
  const curRt = rapidTrigger[sampleId] ?? { keyId: sampleId, enabled: false, pressMm: 0.2, releaseMm: 0.2, global: true };
  const curDz = deadZone[sampleId] ?? { keyId: sampleId, topMm: 0.1, bottomMm: 0.1, enabled: true, global: true };

  const [apVal, setApVal] = useState(curAp);
  const [rtEnabled, setRtEnabled] = useState(curRt.enabled);
  const [rtPress, setRtPress] = useState(curRt.pressMm);
  const [rtRelease, setRtRelease] = useState(curRt.releaseMm);
  const [dzTop, setDzTop] = useState(curDz.topMm);
  const [dzBottom, setDzBottom] = useState(curDz.bottomMm);
  const [calActive, setCalActive] = useState(false);
  const [calRanges, setCalRanges] = useState<CalibrationRangeRecord[]>([]);

  const step = precisionMm > 0 ? precisionMm : 0.005;

  const selectGroup = (group: 'all' | 'wasd' | 'fps' | 'none') => {
    if (group === 'all') onSelectIds(new Set(HERO68_KEYS.map((k) => k.id)));
    else if (group === 'wasd') onSelectIds(new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD']));
    else if (group === 'fps') onSelectIds(new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ControlLeft', 'KeyQ', 'KeyE', 'KeyR']));
    else onSelectIds(new Set());
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[6px] p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-[12px] text-[var(--text-secondary)]">
          Đang áp dụng cho: <strong className="text-[var(--accent-primary)]">{selectedIds.size > 0 ? `${selectedIds.size} phím đã chọn` : 'Tất cả 68 phím'}</strong> • Độ chính xác cảm biến Hall: <span className="font-mono text-[var(--text-primary)]">{step} mm</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <FlatButton size="sm" variant="secondary" onClick={() => selectGroup('wasd')}>Chọn WASD</FlatButton>
          <FlatButton size="sm" variant="secondary" onClick={() => selectGroup('fps')}>Cụm FPS</FlatButton>
          <FlatButton size="sm" variant="secondary" onClick={() => selectGroup('all')}>Tất cả 68 phím</FlatButton>
          <FlatButton size="sm" variant="ghost" onClick={() => selectGroup('none')}>Bỏ chọn</FlatButton>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Điểm nhận phím (Actuation Point) */}
        <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[6px] p-4 space-y-3.5">
          <SectionHeader
            icon={<Gauge className="w-3.5 h-3.5" strokeWidth={1.5} />}
            title="Điểm nhận phím (Actuation)"
            right={
              <FlatButton size="sm" variant="primary" onClick={() => onSaveActuation(targets.map((keyId) => ({ keyId, distanceMm: apVal, global: targets.length === 68 })))}>
                <Check className="w-3 h-3" strokeWidth={1.75} /> Ghi
              </FlatButton>
            }
          />
          <div className="text-center py-2">
            <div className="text-[28px] font-mono font-bold text-[var(--accent-primary)]">{apVal.toFixed(3)} mm</div>
            <div className="text-[11px] text-[var(--text-muted)]">Hành trình: 0.100 – 3.400 mm</div>
          </div>
          <input type="range" min={0.1} max={3.4} step={step} value={apVal} onChange={(e) => setApVal(Number(e.target.value))} className="w-full flat-slider" />
          <div className="grid grid-cols-4 gap-1.5">
            {[0.2, 0.5, 1.2, 2.0].map((v) => (
              <FlatButton key={v} size="sm" variant={Math.abs(apVal - v) < 0.01 ? 'primary' : 'secondary'} onClick={() => setApVal(v)}>
                {v}mm
              </FlatButton>
            ))}
          </div>
        </section>

        {/* Rapid Trigger (RT) */}
        <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[6px] p-4 space-y-3.5">
          <SectionHeader
            icon={<Activity className="w-3.5 h-3.5" strokeWidth={1.5} />}
            title="Rapid Trigger (RT)"
            right={
              <FlatButton size="sm" variant="primary" onClick={() => onSaveRT(targets.map((keyId) => ({ keyId, enabled: rtEnabled, pressMm: rtPress, releaseMm: rtRelease, global: targets.length === 68 })))}>
                <Check className="w-3 h-3" strokeWidth={1.75} /> Ghi
              </FlatButton>
            }
          />
          <div className="flex items-center justify-between px-3 py-2 rounded-[4px] bg-[var(--bg-raised)] border border-[var(--border-subtle)]">
            <span className="text-[12px] font-medium">Bật Rapid Trigger</span>
            <FlatToggle checked={rtEnabled} onChange={setRtEnabled} />
          </div>
          <div className={`space-y-3 ${rtEnabled ? '' : 'opacity-45 pointer-events-none'}`}>
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[var(--text-secondary)]">Độ nhạy nhấn xuống (Press)</span>
                <span className="font-mono text-[var(--accent-primary)]">{rtPress.toFixed(3)} mm</span>
              </div>
              <input type="range" min={step} max={2.0} step={step} value={rtPress} onChange={(e) => setRtPress(Number(e.target.value))} className="w-full flat-slider" />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[var(--text-secondary)]">Độ nhạy nhả phím (Release)</span>
                <span className="font-mono text-[var(--accent-secondary)]">{rtRelease.toFixed(3)} mm</span>
              </div>
              <input type="range" min={step} max={2.0} step={step} value={rtRelease} onChange={(e) => setRtRelease(Number(e.target.value))} className="w-full flat-slider" />
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[0.05, 0.1, 0.2].map((v) => (
                <FlatButton key={v} size="sm" variant="secondary" onClick={() => { setRtPress(v); setRtRelease(v); }}>
                  {v}mm
                </FlatButton>
              ))}
            </div>
          </div>
        </section>

        {/* Dead Zone & Hiệu chuẩn Hall */}
        <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[6px] p-4 space-y-3.5">
          <SectionHeader
            title="Vùng chết (Dead Zone)"
            right={
              <FlatButton size="sm" variant="primary" onClick={() => onSaveDeadZone(targets.map((keyId) => ({ keyId, topMm: dzTop, bottomMm: dzBottom, enabled: true, global: targets.length === 68 })))}>
                <Check className="w-3 h-3" strokeWidth={1.75} /> Ghi
              </FlatButton>
            }
          />
          <div className="space-y-2.5">
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[var(--text-secondary)]">Vùng chết trên (Top)</span>
                <span className="font-mono text-[var(--text-primary)]">{dzTop.toFixed(3)} mm</span>
              </div>
              <input type="range" min={0} max={1.0} step={step} value={dzTop} onChange={(e) => setDzTop(Number(e.target.value))} className="w-full flat-slider" />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[var(--text-secondary)]">Vùng chết dưới (Bottom)</span>
                <span className="font-mono text-[var(--text-primary)]">{dzBottom.toFixed(3)} mm</span>
              </div>
              <input type="range" min={0} max={1.0} step={step} value={dzBottom} onChange={(e) => setDzBottom(Number(e.target.value))} className="w-full flat-slider" />
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
            <div className="section-label">Hiệu chuẩn cảm biến Hall (CMD 0x94)</div>
            <div className="grid grid-cols-2 gap-2">
              <FlatButton
                size="sm"
                variant={calActive ? 'secondary' : 'primary'}
                disabled={calActive}
                onClick={async () => {
                  const ok = await window.hero68.calStart();
                  if (ok) setCalActive(true);
                }}
              >
                <Play className="w-3 h-3" strokeWidth={1.5} /> Bắt đầu
              </FlatButton>
              <FlatButton
                size="sm"
                variant="danger"
                disabled={!calActive}
                onClick={async () => {
                  await window.hero68.calStop();
                  setCalActive(false);
                  const r = await window.hero68.calRanges();
                  setCalRanges(r);
                }}
              >
                <Square className="w-3 h-3" strokeWidth={1.5} /> Dừng & đọc
              </FlatButton>
            </div>
            <div className="text-[10px] text-[var(--text-muted)]">
              {calActive
                ? 'Đang hiệu chuẩn: hãy nhấn lún hết hành trình toàn bộ 68 phím rồi bấm Dừng.'
                : calRanges.length > 0
                ? `Đã đọc phạm vi ADC của ${calRanges.length} phím.`
                : 'Dùng khi vừa thay switch nam châm mới.'}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
