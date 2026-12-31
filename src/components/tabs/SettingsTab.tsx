import React, { useState } from 'react';
import { AlertTriangle, Cpu, Layers, RotateCcw, Settings, ShieldCheck } from 'lucide-react';
import { POLLING_RATES } from '../../data/hero68Layout';
import { DeviceInfo, PersistedStore } from '../../types';
import { ControlRow, FlatButton, FlatToggle, SectionHeader } from '../ui/FlatPrimitives';

interface SettingsTabProps {
  info: DeviceInfo;
  slotNames: string[];
  store: PersistedStore;
  onUpdateStore: (next: PersistedStore) => void;
  onChangeSlotName: (idx: number, name: string) => void;
  onRefreshInfo: () => void;
  onNotify: (msg: string) => void;
}

export const SettingsTab: React.FC<SettingsTabProps> = ({
  info,
  slotNames,
  store,
  onUpdateStore,
  onChangeSlotName,
  onRefreshInfo,
  onNotify,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[6px] p-4 space-y-4">
        <SectionHeader icon={<Cpu className="w-3.5 h-3.5" strokeWidth={1.5} />} title="Thông tin & Slot bộ nhớ trên phím" />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[11px]">
          <div className="p-2.5 rounded-[4px] bg-[var(--bg-raised)] border border-[var(--border-subtle)]">
            <div className="text-[9px] text-[var(--text-muted)]">FIRMWARE</div>
            <div className="text-[12px] text-[var(--text-primary)] font-semibold mt-0.5">{info.fwVersion || '--'}</div>
          </div>
          <div className="p-2.5 rounded-[4px] bg-[var(--bg-raised)] border border-[var(--border-subtle)]">
            <div className="text-[9px] text-[var(--text-muted)]">ĐỘ CHÍNH XÁC</div>
            <div className="text-[12px] text-[var(--accent-primary)] font-semibold mt-0.5">{info.rtPrecisionMm} mm</div>
          </div>
          <div className="p-2.5 rounded-[4px] bg-[var(--bg-raised)] border border-[var(--border-subtle)]">
            <div className="text-[9px] text-[var(--text-muted)]">PIN HIỆN TẠI</div>
            <div className="text-[12px] text-[var(--text-primary)] font-semibold mt-0.5">{info.batteryPercent}%</div>
          </div>
          <div className="p-2.5 rounded-[4px] bg-[var(--bg-raised)] border border-[var(--border-subtle)]">
            <div className="text-[9px] text-[var(--text-muted)]">UUID</div>
            <div className="text-[10px] text-[var(--text-secondary)] truncate mt-1">{info.uuidHex || '--'}</div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-secondary)]">
            <Layers className="w-3.5 h-3.5 text-[var(--accent-primary)]" strokeWidth={1.5} />
            3 Hồ sơ lưu trong bộ nhớ phím (Fn + P1 / P2 / P3)
          </div>
          <div className="space-y-2">
            {([0, 1, 2] as const).map((slot) => {
              const active = info.activeSlot === slot;
              return (
                <div key={slot} className="flex items-center gap-2">
                  <FlatButton
                    size="sm"
                    variant={active ? 'primary' : 'secondary'}
                    className="w-20 shrink-0"
                    onClick={async () => {
                      const ok = await window.hero68.selectSlot(slot);
                      if (ok) { onRefreshInfo(); onNotify(`Đã chuyển sang Slot P${slot + 1}`); }
                    }}
                  >
                    P{slot + 1} {active ? '●' : ''}
                  </FlatButton>
                  <input
                    value={slotNames[slot] ?? `Slot P${slot + 1}`}
                    onChange={(e) => onChangeSlotName(slot, e.target.value)}
                    className="flat-input flex-1 px-2.5 py-1 text-[12px]"
                  />
                  <FlatButton
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      const ok = await window.hero68.writeSlotName(slot, slotNames[slot] ?? `Slot P${slot + 1}`);
                      onNotify(ok ? `Đã đổi tên Slot P${slot + 1}` : 'Lỗi đổi tên Slot');
                    }}
                  >
                    Lưu tên
                  </FlatButton>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
          <div className="text-[12px] font-medium text-[var(--text-secondary)]">Tần số quét USB (Polling Rate)</div>
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
            {POLLING_RATES.map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={async () => {
                  const ok = await window.hero68.setPolling(rate);
                  onNotify(ok ? `Đã đặt Polling Rate: ${rate} Hz` : 'Lỗi đổi Polling Rate');
                }}
                className={`py-1.5 rounded-[3px] border text-[11px] font-mono cursor-pointer ${
                  info.pollingRate === rate
                    ? 'bg-[var(--bg-overlay)] border-[var(--accent-primary)] text-[var(--accent-primary)] font-semibold'
                    : 'bg-[var(--bg-raised)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                }`}
              >
                {rate >= 1000 ? `${rate / 1000}K` : rate}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="space-y-4">
        <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-[6px] p-4 space-y-3">
          <SectionHeader icon={<Settings className="w-3.5 h-3.5" strokeWidth={1.5} />} title="Cài đặt phần cứng & Ứng dụng" />
          <div className="bg-[var(--bg-raised)] border border-[var(--border-subtle)] rounded-[6px]">
            <ControlRow
              label="Hệ điều hành bàn phím"
              control={
                <div className="flex gap-1">
                  <FlatButton size="sm" variant={!info.isMac ? 'primary' : 'secondary'} onClick={() => void window.hero68.setOsMode(false)}>Windows</FlatButton>
                  <FlatButton size="sm" variant={info.isMac ? 'primary' : 'secondary'} onClick={() => void window.hero68.setOsMode(true)}>macOS</FlatButton>
                </div>
              }
            />
            <ControlRow
              label="Khóa phím Windows (Win Lock)"
              control={<FlatToggle checked={info.winLock} onChange={(v) => void window.hero68.setWinLock(v)} />}
            />
            <ControlRow
              label="Thời gian tự ngủ không dây"
              control={
                <select
                  value={info.sleepSeconds}
                  onChange={(e) => void window.hero68.setSleep(Number(e.target.value))}
                  className="flat-input px-2 py-1 text-[11px] font-mono"
                >
                  <option value={0}>Không ngủ</option>
                  <option value={60}>1 phút</option>
                  <option value={120}>2 phút</option>
                  <option value={300}>5 phút</option>
                  <option value={600}>10 phút</option>
                  <option value={1800}>30 phút</option>
                </select>
              }
            />
            <ControlRow
              label="Chống nhiễu cảm biến Hall (Hall Debounce)"
              control={<FlatToggle checked={info.hallDebounce} onChange={(v) => void window.hero68.setHallDebounce(v)} />}
            />
            <ControlRow
              label="Tự động hiệu chuẩn nam châm (Auto Calibration)"
              control={<FlatToggle checked={info.autoCalibration} onChange={(v) => void window.hero68.setAutoCal(v)} />}
            />
            <ControlRow
              label="Thu gọn xuống khay hệ thống khi đóng"
              control={<FlatToggle checked={store.minimizeToTray} onChange={(v) => onUpdateStore({ ...store, minimizeToTray: v })} />}
            />
            <ControlRow
              noBorder
              label="Tự khởi động cùng Windows"
              control={<FlatToggle checked={store.startWithWindows} onChange={(v) => { void window.hero68.setAutoStart(v); onUpdateStore({ ...store, startWithWindows: v }); }} />}
            />
          </div>

          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
            {!confirmReset ? (
              <FlatButton variant="danger" className="w-full" onClick={() => setConfirmReset(true)}>
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.5} /> Khôi phục cài đặt gốc bàn phím
              </FlatButton>
            ) : (
              <div className="p-3 rounded-[4px] bg-[var(--bg-raised)] border border-[var(--danger)]/50 space-y-2">
                <div className="flex items-center gap-2 text-[12px] text-[var(--danger)] font-medium">
                  <AlertTriangle className="w-4 h-4" strokeWidth={1.75} /> Xác nhận reset toàn bộ cài đặt về gốc?
                </div>
                <div className="flex justify-end gap-2">
                  <FlatButton size="sm" variant="secondary" onClick={() => setConfirmReset(false)}>Hủy</FlatButton>
                  <FlatButton size="sm" variant="danger" onClick={async () => {
                    const ok = await window.hero68.factoryReset();
                    setConfirmReset(false);
                    onNotify(ok ? 'Đã gửi lệnh khôi phục gốc tới HERO 68 Air' : 'Lỗi reset bàn phím');
                  }}>Đồng ý reset</FlatButton>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="bg-[var(--bg-surface)] border border-[var(--accent-primary)]/40 rounded-[6px] p-4 flex items-start gap-3">
          <ShieldCheck className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" strokeWidth={1.5} />
          <div className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
            An toàn tuyệt đối: Không hỗ trợ nạp/flash Firmware ROM (0% nguy cơ hỏng mạch). Toàn bộ giao tiếp dùng giao thức ByteTech 0x09 chuẩn trên cổng <span className="font-mono text-[var(--text-primary)]">372E:103E UP=0xFF60</span>.
          </div>
        </section>
      </div>
    </div>
  );
};
