import React from 'react';

interface FlatButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md';
}

export const FlatButton: React.FC<FlatButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  className = '',
  children,
  ...props
}) => {
  const sz = size === 'sm' ? 'px-2.5 py-1 text-[11px] gap-1.5' : 'px-3.5 py-1.5 text-[12px] gap-1.5';
  const styles =
    variant === 'primary'
      ? 'bg-[var(--accent-primary)] text-[#0e0f11] border-[var(--accent-primary)] hover:brightness-110 font-semibold'
      : variant === 'danger'
      ? 'bg-[var(--danger)]/15 text-[var(--danger)] border-[var(--danger)]/50 hover:bg-[var(--danger)]/25'
      : variant === 'ghost'
      ? 'bg-transparent text-[var(--text-secondary)] border-transparent hover:bg-[var(--bg-overlay)] hover:text-[var(--text-primary)]'
      : 'bg-[var(--bg-raised)] text-[var(--text-primary)] border-[var(--border-strong)] hover:bg-[var(--bg-overlay)]';
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex items-center justify-center rounded-[3px] border transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${sz} ${styles} ${className}`}
    >
      {children}
    </button>
  );
};

export const FlatToggle: React.FC<{ checked: boolean; onChange: (v: boolean) => void; label?: string }> = ({
  checked,
  onChange,
  label,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`relative w-8 h-4 rounded-full border transition-colors cursor-pointer shrink-0 ${
      checked ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)]' : 'bg-[var(--bg-base)] border-[var(--border-strong)]'
    }`}
  >
    <span
      className={`absolute top-0.5 w-2.5 h-2.5 rounded-full transition-transform ${
        checked ? 'left-[17px] bg-[#0e0f11]' : 'left-0.5 bg-[var(--text-muted)]'
      }`}
    />
  </button>
);

export const SectionHeader: React.FC<{ icon?: React.ReactNode; title: string; right?: React.ReactNode }> = ({
  icon,
  title,
  right,
}) => (
  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
    <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
      {icon && <span className="text-[var(--accent-primary)]">{icon}</span>}
      <span>{title}</span>
    </div>
    {right}
  </div>
);

export const ControlRow: React.FC<{ label: string; hint?: string; control: React.ReactNode; noBorder?: boolean }> = ({
  label,
  hint,
  control,
  noBorder,
}) => (
  <div className={`px-3.5 py-2.5 flex items-center justify-between gap-4 ${noBorder ? '' : 'border-b border-[var(--border-subtle)]'}`}>
    <div className="min-w-0">
      <div className="text-[12px] font-medium text-[var(--text-primary)]">{label}</div>
      {hint && <div className="text-[11px] text-[var(--text-muted)] mt-0.5">{hint}</div>}
    </div>
    <div className="shrink-0">{control}</div>
  </div>
);
