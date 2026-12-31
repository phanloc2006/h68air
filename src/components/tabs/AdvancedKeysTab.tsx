import React, { useState } from 'react';
import { Check, Layers, Trash2 } from 'lucide-react';
import { HERO68_KEYS, REMAP_KEY_OPTIONS } from '../../data/hero68Layout';
import { FlatButton, SectionHeader } from '../ui/FlatPrimitives';

interface AdvancedKeysTabProps {
  onNotify: (msg: string) => void;
}

export const AdvancedKeysTab: React.FC<AdvancedKeysTabProps> = ({ onNotify }) => {
  const [layer, setLayer] = useState<0 | 1 | 2>(0);
  const [socdA, setSocdA] = useState('KeyA');
  const [socdB, setSocdB] = useState('KeyD');
  const [socdMode, setSocdMode] = useState(0); // 0 = Last input priority

  const [mtKey, setMtKey] = useState('CapsLock');
  const [mtTap, setMtTap] = useState(0x00290000); // Esc
  const [mtHold, setMtHold] = useState(0x00390000); // CapsLock
  const [mtDelay, setMtDelay] = useState(200);

  const [tglKey, setTglKey] = useState('KeyF');
  const [tglCode, setTglCode] = useState(0x00090000);
  const [tglDelay, setTglDelay] = useState(200);

  const [delKey, setDelKey] = useState('KeyA');

  return (
    <div className="space-y-4">
      <div className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[6px] p-3 flex items-center justify-between">
        <span className="text-[12px] text-[var(--text-secondary)]">Chọn lớp phím áp dụng tính năng từ tính nâng cao (CMD 0x12):</span>
        <div className="flex gap-1.5">
          {([0, 1, 2] as const).map((l) => (
            <FlatButton key={l} size="sm" variant={layer === l ? 'primary' : 'secondary'} onClick={() => setLayer(l)}>
              {l === 0 ? 'Lớp chính' : `Lớp Fn${l}`}
            </FlatButton>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* SOCD / Snap Tap */}
        <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[6px] p-4 space-y-3">
          <SectionHeader icon={<Layers className="w-3.5 h-3.5" strokeWidth={1.5} />} title="SOCD / Snap Tap" />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="text-[10px] text-[var(--text-muted)] mb-1">Phím A</div>
              <select value={socdA} onChange={(e) => setSocdA(e.target.value)} className="flat-input w-full px-2 py-1.5 text-[12px]">
                {HERO68_KEYS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
              </select>
            </div>
            <div>
              <div className="text-[10px] text-[var(--text-muted)] mb-1">Phím B</div>
              <select value={socdB} onChange={(e) => setSocdB(e.target.value)} className="flat-input w-full px-2 py-1.5 text-[12px]">
                {HERO68_KEYS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
              </select>
            </div>
          </div>
          <div>
            <div className="text-[10px] text-[var(--text-muted)] mb-1">Chế độ ưu tiên</div>
            <select value={socdMode} onChange={(e) => setSocdMode(Number(e.target.value))} className="flat-input w-full px-2 py-1.5 text-[12px]">
              <option value={0}>Ưu tiên phím nhấn sau cùng (Last Priority)</option>
              <option value={1}>Ưu tiên Phím A</option>
              <option value={2}>Ưu tiên Phím B</option>
              <option value={3}>Triệt tiêu cả 2 (Neutral)</option>
            </select>
          </div>
          <div className="flex gap-1.5">
            <FlatButton size="sm" variant="secondary" onClick={() => { setSocdA('KeyA'); setSocdB('KeyD'); setSocdMode(0); }}>A + D</FlatButton>
            <FlatButton size="sm" variant="secondary" onClick={() => { setSocdA('KeyW'); setSocdB('KeyS'); setSocdMode(0); }}>W + S</FlatButton>
          </div>
          <FlatButton variant="primary" className="w-full" onClick={async () => {
            const ok = await window.hero68.setSocd(layer, socdA, socdB, socdMode);
            onNotify(ok ? `Đã bật SOCD cho cặp ${socdA} + ${socdB}` : 'Lỗi ghi SOCD xuống bàn phím');
          }}>
            <Check className="w-3.5 h-3.5" strokeWidth={1.75} /> Áp dụng SOCD
          </FlatButton>
        </section>

        {/* Mod-Tap */}
        <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[6px] p-4 space-y-3">
          <SectionHeader title="Mod-Tap (Chạm / Giữ)" />
          <div className="space-y-2">
            <div>
              <div className="text-[10px] text-[var(--text-muted)] mb-1">Phím gốc</div>
              <select value={mtKey} onChange={(e) => setMtKey(e.target.value)} className="flat-input w-full px-2 py-1.5 text-[12px]">
                {HERO68_KEYS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
              </select>
            </div>
            <div>
              <div className="text-[10px] text-[var(--text-muted)] mb-1">Chạm nhanh ra phím</div>
              <select value={mtTap} onChange={(e) => setMtTap(Number(e.target.value))} className="flat-input w-full px-2 py-1.5 text-[12px]">
                {REMAP_KEY_OPTIONS.map((o) => <option key={o.code} value={o.code}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <div className="text-[10px] text-[var(--text-muted)] mb-1">Nhấn giữ ra phím</div>
              <select value={mtHold} onChange={(e) => setMtHold(Number(e.target.value))} className="flat-input w-full px-2 py-1.5 text-[12px]">
                {REMAP_KEY_OPTIONS.map((o) => <option key={o.code} value={o.code}>{o.label}</option>)}
              </select>
            </div>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[var(--text-secondary)]">Ngưỡng giữ (ms)</span>
              <input type="number" min={50} max={1000} value={mtDelay} onChange={(e) => setMtDelay(Number(e.target.value))} className="flat-input w-20 px-2 py-1 font-mono text-center" />
            </div>
          </div>
          <FlatButton variant="primary" className="w-full" onClick={async () => {
            const ok = await window.hero68.setModTap(layer, mtKey, mtTap, mtHold, mtDelay);
            onNotify(ok ? `Đã gán Mod-Tap cho ${mtKey}` : 'Lỗi ghi Mod-Tap');
          }}>
            <Check className="w-3.5 h-3.5" strokeWidth={1.75} /> Áp dụng Mod-Tap
          </FlatButton>
        </section>

        {/* Toggle + Delete */}
        <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[6px] p-4 flex flex-col justify-between gap-3">
          <div className="space-y-2.5">
            <SectionHeader title="Toggle (Bật/tắt giữ phím)" />
            <select value={tglKey} onChange={(e) => setTglKey(e.target.value)} className="flat-input w-full px-2 py-1.5 text-[12px]">
              {HERO68_KEYS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
            </select>
            <select value={tglCode} onChange={(e) => setTglCode(Number(e.target.value))} className="flat-input w-full px-2 py-1.5 text-[12px]">
              {REMAP_KEY_OPTIONS.map((o) => <option key={o.code} value={o.code}>{o.label}</option>)}
            </select>
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[var(--text-secondary)]">Thời gian trễ (ms)</span>
              <input type="number" min={50} max={1000} value={tglDelay} onChange={(e) => setTglDelay(Number(e.target.value))} className="flat-input w-20 px-2 py-1 font-mono text-center" />
            </div>
            <FlatButton variant="primary" className="w-full" onClick={async () => {
              const ok = await window.hero68.setToggle(layer, tglKey, tglCode, tglDelay);
              onNotify(ok ? `Đã gán Toggle cho ${tglKey}` : 'Lỗi ghi Toggle');
            }}>
              <Check className="w-3.5 h-3.5" strokeWidth={1.75} /> Áp dụng Toggle
            </FlatButton>
          </div>

          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
            <div className="section-label">Xóa thiết lập nâng cao</div>
            <div className="flex gap-2">
              <select value={delKey} onChange={(e) => setDelKey(e.target.value)} className="flat-input flex-1 px-2 py-1 text-[12px]">
                {HERO68_KEYS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
              </select>
              <FlatButton size="sm" variant="danger" onClick={async () => {
                const ok = await window.hero68.deleteAdv(layer, delKey);
                onNotify(ok ? `Đã xóa chức năng nâng cao trên ${delKey}` : 'Lỗi xóa');
              }}>
                <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} /> Xóa
              </FlatButton>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
