import React from 'react';
import { Battery, Minus, RefreshCw, Square, X } from 'lucide-react';
import { ConnectionState } from '../types';
import { FlatButton } from './ui/FlatPrimitives';

interface TopBarProps {
  conn: ConnectionState;
  onToggleMock: () => void;
  onScan: () => void;
  onRefreshSnapshot: () => void;
}

export const TopBar: React.FC<TopBarProps> = React.memo(({ conn, onToggleMock, onScan, onRefreshSnapshot }) => {
  return (
    <header
      data-tauri-drag-region
      className="h-[44px] bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] px-3 flex items-center justify-between gap-3 drag-region shrink-0 select-none"
    >
      <div data-tauri-drag-region className="flex items-center gap-2.5 min-w-0">
        <div className="pointer-events-none w-6 h-6 rounded-[4px] bg-[var(--accent-primary)]/15 border border-[var(--accent-primary)]/50 flex items-center justify-center text-[10px] font-bold font-mono text-[var(--accent-primary)]">
          H68
        </div>
        <div className="pointer-events-none flex items-baseline gap-2 min-w-0">
          <span className="text-[12px] font-bold tracking-[0.06em] uppercase text-[var(--text-primary)] whitespace-nowrap">
            h68air
          </span>
          <span className="hidden md:inline text-[11px] text-[var(--text-muted)] truncate">
            AULA HERO 68 HE Air • 68 phím từ tính • 8K Hz
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 no-drag">
        <div
          className={`px-2.5 py-1 rounded-[3px] border text-[11px] font-mono inline-flex items-center gap-1.5 ${
            conn.connected
              ? 'border-[var(--accent-primary)]/50 bg-[var(--accent-primary)]/10 text-[var(--accent-primary)]'
              : 'border-[var(--border-strong)] bg-[var(--bg-raised)] text-[var(--text-muted)]'
          }`}
        >
          <span className={`w-1.5 h-1.5 rounded-full ${conn.connected ? 'bg-[var(--accent-primary)]' : 'bg-[var(--text-muted)]'}`} />
          <span>
            {conn.connected
              ? conn.mode === 'mock'
                ? 'MÔ PHỎNG'
                : `${conn.mode === 'usb' ? 'USB-C' : conn.pid === '106C' ? '2.4G 8K' : '2.4G'} ${conn.vid}:${conn.pid}`
              : 'Chưa kết nối'}
          </span>
        </div>

        {conn.connected && conn.info.fwVersion && (
          <div className="hidden sm:inline-flex items-center gap-1.5 px-2 py-1 rounded-[3px] bg-[var(--bg-raised)] border border-[var(--border-subtle)] text-[10px] font-mono text-[var(--text-secondary)]">
            <span>{conn.info.fwVersion}</span>
            <span>•</span>
            <span>{conn.info.pollingRate}Hz</span>
          </div>
        )}

        {conn.connected && (
          <div className="inline-flex items-center gap-1 px-2 py-1 rounded-[3px] bg-[var(--bg-raised)] border border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-primary)]">
            <Battery className="w-3.5 h-3.5 text-[var(--accent-primary)]" strokeWidth={1.5} />
            <span>{conn.info.batteryPercent}%</span>
          </div>
        )}

        <FlatButton size="sm" variant={conn.mockEnabled ? 'primary' : 'secondary'} onClick={onToggleMock}>
          Demo: {conn.mockEnabled ? 'BẬT' : 'TẮT'}
        </FlatButton>

        <FlatButton size="sm" variant="secondary" onClick={conn.connected ? onRefreshSnapshot : onScan} title="Đọc lại cấu hình từ bàn phím">
          <RefreshCw className="w-3 h-3" strokeWidth={1.75} />
          {conn.connected ? 'Đồng bộ' : 'Quét phím'}
        </FlatButton>

        <div className="flex items-center ml-1 border-l border-[var(--border-subtle)] pl-1">
          <button
            type="button"
            onClick={() => void window.hero68.minimizeWindow()}
            className="w-7 h-7 flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-overlay)] hover:text-[var(--text-primary)] rounded-[2px] cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => void window.hero68.maximizeWindow()}
            className="w-7 h-7 flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--bg-overlay)] hover:text-[var(--text-primary)] rounded-[2px] cursor-pointer"
          >
            <Square className="w-3 h-3" strokeWidth={1.5} />
          </button>
          <button
            type="button"
            onClick={() => void window.hero68.closeWindow()}
            className="w-7 h-7 flex items-center justify-center text-[var(--text-muted)] hover:bg-[var(--danger)] hover:text-white rounded-[2px] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </header>
  );
});
