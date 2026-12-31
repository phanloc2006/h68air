import React, { useState } from 'react';
import { Check, Keyboard } from 'lucide-react';
import { HERO68_KEYS, REMAP_KEY_OPTIONS } from '../../data/hero68Layout';
import { FlatButton, SectionHeader } from '../ui/FlatPrimitives';

interface RemapTabProps {
  selectedIds: Set<string>;
  onNotify: (msg: string) => void;
}

export const RemapTab: React.FC<RemapTabProps> = ({ selectedIds, onNotify }) => {
  const [layer, setLayer] = useState<0 | 1 | 2>(0);
  const [targetKey, setTargetKey] = useState<string>('Insert');
  const [targetCode, setTargetCode] = useState<number>(0x004a0000); // Home default example

  const activeKeyId = Array.from(selectedIds)[0] ?? targetKey;
  const activeKey = HERO68_KEYS.find((k) => k.id === activeKeyId) ?? HERO68_KEYS[0];

  return (
    <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[6px] p-4 space-y-4">
      <SectionHeader
        icon={<Keyboard className="w-3.5 h-3.5" strokeWidth={1.5} />}
        title={`Gán lại phím: ${activeKey.label} (${activeKey.id}) — CMD 0x03`}
        right={
          <div className="flex gap-1.5">
            {([0, 1, 2] as const).map((l) => (
              <FlatButton key={l} size="sm" variant={layer === l ? 'primary' : 'secondary'} onClick={() => setLayer(l)}>
                {l === 0 ? 'Lớp chính' : `Lớp Fn${l}`}
              </FlatButton>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-end">
        <div className="space-y-1.5">
          <div className="text-[11px] text-[var(--text-secondary)]">Phím vật lý cần đổi (hoặc bấm trực tiếp trên bàn phím phía trên)</div>
          <select value={activeKey.id} onChange={(e) => setTargetKey(e.target.value)} className="flat-input w-full px-3 py-2 text-[12px]">
            {HERO68_KEYS.map((k) => (
              <option key={k.id} value={k.id}>{k.label} ({k.id})</option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] text-[var(--text-secondary)]">Chức năng mới muốn gán</div>
          <select value={targetCode} onChange={(e) => setTargetCode(Number(e.target.value))} className="flat-input w-full px-3 py-2 text-[12px]">
            {REMAP_KEY_OPTIONS.map((o) => (
              <option key={o.code} value={o.code}>{o.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border-subtle)]">
        <FlatButton
          variant="primary"
          onClick={async () => {
            const ok = await window.hero68.writeRemap(layer, [[activeKey.id, targetCode]]);
            onNotify(ok ? `Đã gán phím ${activeKey.label} trên lớp ${layer === 0 ? 'chính' : `Fn${layer}`}` : 'Lỗi ghi gán phím xuống HERO 68 Air');
          }}
        >
          <Check className="w-3.5 h-3.5" strokeWidth={1.75} />
          Ghi phím xuống bàn phím
        </FlatButton>
      </div>
    </section>
  );
};
