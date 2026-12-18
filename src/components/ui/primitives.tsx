import { AnimatePresence, motion } from 'framer-motion';
import { BadgeCheck, X } from 'lucide-react';
import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { HEALTH_META } from '../../data/constants';
import type { HealthLevel } from '../../types/startup';

export const EASE = [0.28, 0.11, 0.32, 1] as const;
export const SPRING = { type: 'spring', stiffness: 380, damping: 32 } as const;

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/* ===== Nút pill ===== */
type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dark' | 'green';
const BTN: Record<BtnVariant, string> = {
  primary: 'bg-brand text-white hover:bg-brand-deep',
  secondary: 'bg-white text-ink border border-hair-strong hover:bg-canvas',
  ghost: 'bg-transparent text-brand hover:bg-brand-soft',
  danger: 'bg-coral-soft text-[#B91C1C] hover:bg-[#FECACA]',
  dark: 'bg-ink text-white hover:bg-black',
  green: 'bg-green text-white hover:bg-[#15803D]',
};
export function PillButton({
  variant = 'primary',
  size = 'md',
  icon,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md' | 'lg'; icon?: ReactNode }) {
  const s = size === 'sm' ? 'h-8 px-3.5 text-[13px] gap-1.5' : size === 'lg' ? 'h-12 px-6 text-[17px] gap-2' : 'h-10 px-4.5 text-[15px] gap-2';
  return (
    <button
      type="button"
      className={cx('inline-flex shrink-0 items-center justify-center rounded-full font-medium transition-colors duration-200 disabled:opacity-45', s, BTN[variant], className)}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}

export function IconButton({ label, className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button type="button" aria-label={label} title={label} className={cx('grid size-10 place-items-center rounded-full text-ink transition-colors hover:bg-black/5', className)} {...rest}>
      {children}
    </button>
  );
}

/* ===== Segmented Control kiểu iOS với viên trượt layoutId ===== */
export interface SegOption<T extends string> {
  value: T;
  label: ReactNode;
  icon?: ReactNode;
  badge?: number;
  title?: string;
}
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  size = 'md',
  className,
  ariaLabel,
  full,
}: {
  options: SegOption<T>[];
  value: T;
  onChange: (v: T) => void;
  size?: 'sm' | 'md';
  className?: string;
  ariaLabel: string;
  full?: boolean;
}) {
  const id = useId();
  return (
    <div role="radiogroup" aria-label={ariaLabel} className={cx('relative inline-flex rounded-full bg-black/[0.055] p-[3px]', full && 'flex w-full', className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            title={o.title}
            onClick={() => onChange(o.value)}
            className={cx(
              'relative z-0 inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full font-medium transition-colors',
              size === 'sm' ? 'h-7 px-3 text-[12.5px]' : 'h-8 px-3.5 text-[13.5px]',
              full && 'flex-1',
              active ? 'text-ink' : 'text-ink-2 hover:text-ink',
            )}
          >
            {active && <motion.span layoutId={`seg-${id}`} transition={SPRING} className="absolute inset-0 -z-10 rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.12),0_0_0_0.5px_rgba(0,0,0,0.04)]" />}
            {o.icon}
            {o.label}
            {!!o.badge && <span className="tnum rounded-full bg-coral px-1.5 text-[11px] font-semibold leading-[18px] text-white">{o.badge}</span>}
          </button>
        );
      })}
    </div>
  );
}

/* ===== Badge ===== */
type Tone = 'blue' | 'green' | 'amber' | 'coral' | 'violet' | 'slate' | 'neutral';
const TONE: Record<Tone, string> = {
  blue: 'bg-brand-soft text-brand-deep',
  green: 'bg-green-soft text-[#15803D]',
  amber: 'bg-amber-soft text-[#B45309]',
  coral: 'bg-coral-soft text-[#B91C1C]',
  violet: 'bg-[#EEF2FF] text-[#4F46E5]',
  slate: 'bg-[#F1F5F9] text-[#475569]',
  neutral: 'bg-black/[0.05] text-ink-2',
};
export function Badge({ tone = 'neutral', children, className, icon }: { tone?: Tone; children: ReactNode; className?: string; icon?: ReactNode }) {
  return (
    <span className={cx('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-[3px] text-[12px] font-medium leading-tight', TONE[tone], className)}>
      {icon}
      {children}
    </span>
  );
}

const LEVEL_TONE: Record<HealthLevel, Tone> = { healthy: 'green', watch: 'amber', critical: 'coral' };
export function HealthBadge({ score, level }: { score: number; level: HealthLevel }) {
  return (
    <span title={`Sức khỏe: ${HEALTH_META[level].label}`}>
      <Badge tone={LEVEL_TONE[level]} className="tnum" icon={<span className="size-1.5 rounded-full" style={{ background: HEALTH_META[level].color }} />}>
        {score}/100
        <span className="sr-only">, {HEALTH_META[level].label}</span>
      </Badge>
    </span>
  );
}

export function VerifiedMark({ className }: { className?: string }) {
  return (
    <span title="Đã xác minh" className={cx('inline-flex text-brand', className)}>
      <BadgeCheck className="size-[1.05em]" aria-label="Đã xác minh" />
    </span>
  );
}

/* ===== Đếm số mượt ===== */
export function useCountUp(target: number, duration = 900) {
  const [v, setV] = useState(0);
  const from = useRef(0);
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      setV(target);
      from.current = target;
      return;
    }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setV(a + (target - a) * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
      else from.current = target;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return v;
}

export function CountUp({ value, format = (n: number) => Math.round(n).toLocaleString('vi-VN') }: { value: number; format?: (n: number) => string }) {
  const v = useCountUp(value);
  return <span className="tnum">{format(v)}</span>;
}

/* ===== Vòng điểm sức khỏe kiểu Apple Watch ===== */
export function HealthRing({ score, level, size = 96, stroke = 10, label }: { score: number; level: HealthLevel; size?: number; stroke?: number; label?: string }) {
  const v = useCountUp(score);
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const color = HEALTH_META[level].color;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`Điểm sức khỏe ${score}/100, ${HEALTH_META[level].label}`}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`${color}22`} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className="tnum font-bold leading-none tracking-tight" style={{ fontSize: size * 0.3 }}>{Math.round(v)}</span>
        {label && <span className="mt-0.5 text-[11px] text-ink-3">{label}</span>}
      </div>
    </div>
  );
}

/* ===== Modal kính trung tâm ===== */
export function Modal({ open, onClose, title, children, wide, labelledBy }: { open: boolean; onClose: () => void; title?: string; children: ReactNode; wide?: boolean; labelledBy?: string }) {
  useEffect(() => {
    if (!open) return;
    // capture + stopPropagation: Esc chỉ đóng lớp trên cùng (không đóng luôn Drawer bên dưới)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] flex items-end justify-center sm:items-center sm:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-[2px]" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={labelledBy ? undefined : title}
            aria-labelledby={labelledBy}
            initial={{ y: 40, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 30, opacity: 0, scale: 0.98 }}
            transition={SPRING}
            className={cx('relative max-h-[92dvh] w-full overflow-y-auto rounded-t-[28px] bg-white shadow-lift sm:rounded-[28px]', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}
          >
            {title && (
              <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-hair bg-white/90 px-6 py-4 backdrop-blur">
                <h2 className="text-[19px] font-semibold tracking-tight">{title}</h2>
                <IconButton label="Đóng" onClick={onClose} className="size-9 bg-black/5">
                  <X className="size-4" />
                </IconButton>
              </div>
            )}
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ===== Chip chọn (đơn / đa) ===== */
export function Chip({ active, onClick, children, color }: { active: boolean; onClick: () => void; children: ReactNode; color?: string }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cx(
        'inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[14px] leading-tight transition-colors',
        active ? 'border-brand bg-brand-soft font-medium text-brand-deep' : 'border-hair-strong bg-white text-ink hover:border-ink-3',
      )}
    >
      {color && <span className="size-2 rounded-full" style={{ background: color }} />}
      {children}
    </button>
  );
}

export function ChipGroup({ options, value, onChange, max }: { options: string[]; value: string[]; onChange: (v: string[]) => void; max?: number }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <Chip
            key={o}
            active={on}
            onClick={() => (on ? onChange(value.filter((x) => x !== o)) : (!max || value.length < max) && onChange([...value, o]))}
          >
            {o}
          </Chip>
        );
      })}
    </div>
  );
}

/* ===== Nhãn trường nhập ===== */
export function FieldLabel({ htmlFor, children, required, hint }: { htmlFor?: string; children: ReactNode; required?: boolean; hint?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 flex items-baseline justify-between gap-3 text-[14px] font-medium text-ink">
      <span>
        {children}
        {required && <span className="ml-0.5 text-coral" aria-hidden>*</span>}
      </span>
      {hint && <span className="text-[12px] font-normal text-ink-3">{hint}</span>}
    </label>
  );
}

export function EmptyState({ icon, title, children, action }: { icon: ReactNode; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <div className="mb-4 grid size-14 place-items-center rounded-full bg-brand-soft text-brand">{icon}</div>
      <p className="text-[17px] font-semibold">{title}</p>
      {children && <p className="mt-1 max-w-sm text-[14px] text-ink-2">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Thẻ trắng bo góc chuẩn cho Bento / biểu đồ. */
export function Card({ children, className, as: As = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'section' | 'article' }) {
  return <As className={cx('rounded-[24px] bg-white shadow-tile', className)}>{children}</As>;
}
