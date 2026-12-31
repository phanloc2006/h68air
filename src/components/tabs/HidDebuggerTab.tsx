import React, { useState } from 'react';
import { Send, Terminal, Trash2 } from 'lucide-react';
import { HidLogEntry } from '../../types';
import { FlatButton, SectionHeader } from '../ui/FlatPrimitives';

interface HidDebuggerTabProps {
  logs: HidLogEntry[];
  onClearLogs: () => void;
}

export const HidDebuggerTab: React.FC<HidDebuggerTabProps> = ({ logs, onClearLogs }) => {
  const [cmdHex, setCmdHex] = useState('82');
  const [zoneHex, setZoneHex] = useState('02');
  const [dataHex, setDataHex] = useState('');
  const [lastReply, setLastReply] = useState('');

  return (
    <div className="space-y-4">
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[6px] p-4 space-y-3">
        <SectionHeader icon={<Terminal className="w-3.5 h-3.5" strokeWidth={1.5} />} title="Gửi gói ByteTech 0x09 thủ công (64B)" />
        <div className="flex flex-wrap items-center gap-2">
          <input value={cmdHex} onChange={(e) => setCmdHex(e.target.value)} placeholder="CMD (hex)" className="flat-input w-20 px-2 py-1.5 font-mono text-[12px]" />
          <input value={zoneHex} onChange={(e) => setZoneHex(e.target.value)} placeholder="Zone" className="flat-input w-20 px-2 py-1.5 font-mono text-[12px]" />
          <input value={dataHex} onChange={(e) => setDataHex(e.target.value)} placeholder="Data bytes hex (vd: 00 01)" className="flat-input flex-1 min-w-[200px] px-2.5 py-1.5 font-mono text-[12px]" />
          <FlatButton
            variant="primary"
            size="sm"
            onClick={async () => {
              const cmd = parseInt(cmdHex, 16) || 0;
              const zone = parseInt(zoneHex, 16) || 0;
              const data = dataHex.trim() ? dataHex.trim().split(/\s+/).map((x) => parseInt(x, 16) & 0xff) : [];
              const res = await window.hero68.sendRaw(cmd, zone, data);
              setLastReply(res.ok ? res.hex ?? 'OK' : 'Không nhận được phản hồi');
            }}
          >
            <Send className="w-3 h-3" strokeWidth={1.5} /> Gửi
          </FlatButton>
        </div>
        {lastReply && <div className="p-2 rounded-[3px] bg-[var(--bg-base)] border border-[var(--border-subtle)] font-mono text-[11px] text-[var(--accent-secondary)] break-all">{lastReply}</div>}
      </section>

      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[6px] p-4 space-y-3">
        <SectionHeader
          title={`Nhật ký gói HID (${logs.length})`}
          right={<FlatButton size="sm" variant="secondary" onClick={onClearLogs}><Trash2 className="w-3 h-3" strokeWidth={1.5} /> Xóa nhật ký</FlatButton>}
        />
        <div className="max-h-[460px] overflow-y-auto rounded-[4px] border border-[var(--border-subtle)] bg-[var(--bg-base)] divide-y divide-[var(--border-subtle)] font-mono text-[11px]">
          {logs.length === 0 ? (
            <div className="p-6 text-center text-[var(--text-muted)]">Chưa có gói tin nào.</div>
          ) : (
            logs.map((l) => (
              <div key={l.id} className="px-3 py-1.5 flex items-start gap-2.5">
                <span className="text-[var(--text-muted)] shrink-0">{l.timestamp}</span>
                <span className={`px-1 rounded-[2px] text-[10px] shrink-0 ${
                  l.direction === 'TX' ? 'text-[var(--accent-secondary)]' : l.direction === 'RX' ? 'text-[var(--accent-primary)]' : l.direction === 'ERR' ? 'text-[var(--danger)]' : 'text-[var(--text-muted)]'
                }`}>{l.direction}</span>
                <span className="text-[var(--text-primary)] shrink-0">{l.label}</span>
                <span className="text-[var(--text-muted)] truncate">{l.hex}</span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
