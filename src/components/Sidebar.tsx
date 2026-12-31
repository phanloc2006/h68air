import React from 'react';
import { Gauge, Keyboard, Layers, Settings, Sparkles, Terminal } from 'lucide-react';

export type TabId = 'lighting' | 'magnetic' | 'advanced' | 'remap' | 'settings' | 'debugger';

interface SidebarProps {
  activeTab: TabId;
  onSelect: (t: TabId) => void;
  liveActive?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = React.memo(({ activeTab, onSelect, liveActive }) => {
  const items: { id: TabId; label: string; title: string; icon: React.ReactNode; dot?: boolean }[] = [
    { id: 'lighting', label: 'ĐÈN LED', title: 'Mặc định phím, 34 Hiệu ứng động & 20 Profile tĩnh', icon: <Sparkles className="w-[19px] h-[19px]" strokeWidth={1.5} />, dot: liveActive },
    { id: 'magnetic', label: 'PHÍM TỪ HE', title: 'Điểm nhận phím 0.005mm, Rapid Trigger & Dead Zone', icon: <Gauge className="w-[19px] h-[19px]" strokeWidth={1.5} /> },
    { id: 'advanced', label: 'SOCD / MT', title: 'Snap Tap (SOCD), Mod-Tap & Toggle', icon: <Layers className="w-[19px] h-[19px]" strokeWidth={1.5} /> },
    { id: 'remap', label: 'GÁN PHÍM', title: 'Gán lại phím trên 3 lớp (Chính / Fn1 / Fn2)', icon: <Keyboard className="w-[19px] h-[19px]" strokeWidth={1.5} /> },
    { id: 'settings', label: 'HỆ THỐNG', title: 'Slot P1-P3, Polling 8K Hz, Pin & Cài đặt', icon: <Settings className="w-[19px] h-[19px]" strokeWidth={1.5} /> },
    { id: 'debugger', label: 'GÓI HID', title: 'Theo dõi gói ByteTech 0x09 (64B)', icon: <Terminal className="w-[19px] h-[19px]" strokeWidth={1.5} /> },
  ];

  return (
    <aside className="w-[82px] bg-[var(--bg-base)] border-r border-[var(--border-subtle)] flex flex-col items-stretch py-2 shrink-0">
      <nav className="flex flex-col gap-0.5">
        {items.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              title={item.title}
              onClick={() => onSelect(item.id)}
              className={`relative flex flex-col items-center justify-center gap-1.5 py-3 px-1 transition-colors cursor-pointer ${
                active
                  ? 'text-[var(--accent-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
              }`}
            >
              {active && <span className="absolute left-0 top-2 bottom-2 w-[2px] bg-[var(--accent-primary)]" />}
              <span className="relative">
                {item.icon}
                {item.dot && <span className="absolute -top-0.5 -right-1 w-1.5 h-1.5 rounded-full bg-[var(--accent-primary)]" />}
              </span>
              <span className="text-[9px] font-semibold tracking-[0.06em] uppercase leading-none text-center">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
      <div className="mt-auto px-2 pt-3 border-t border-[var(--border-subtle)] text-center space-y-0.5">
        <div className="text-[9px] font-mono text-[var(--text-muted)]">372E:103E</div>
        <div className="text-[9px] font-mono text-[var(--accent-primary)]">AN TOÀN</div>
      </div>
    </aside>
  );
});
