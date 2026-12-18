import { motion } from 'framer-motion';
import { ChartColumn, ClipboardPen, Gauge, House, MapPinned, Settings2, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useStartup } from '../../context/StartupContext';
import type { RoleMode, ViewKey } from '../../types/startup';
import { LogoMark } from '../ui/brand';
import { SPRING, SegmentedControl, cx } from '../ui/primitives';
import { SettingsPopover } from './SettingsPopover';

export const NAV: { key: ViewKey; label: string; icon: LucideIcon }[] = [
  { key: 'overview', label: 'Tổng quan', icon: House },
  { key: 'map', label: 'Bản đồ số', icon: MapPinned },
  { key: 'stats', label: 'Thống kê', icon: ChartColumn },
  { key: 'ops', label: 'Điều hành', icon: Gauge },
  { key: 'portal', label: 'Khai báo', icon: ClipboardPen },
];

const ROLE_TOAST: Record<RoleMode, string> = {
  manager: 'Vai trò Cán bộ: xem đầy đủ hồ sơ, cảnh báo và công cụ điều hành',
  youth: 'Vai trò Thanh niên: khai báo, cập nhật và xem hồ sơ của bạn',
  public: 'Chế độ Công khai: chỉ hiện hồ sơ đã xác minh, ẩn SĐT, ngày sinh, khoản vay',
};

export function useOpsBadge() {
  const { all, role } = useStartup();
  if (role !== 'manager') return 0;
  return all.filter((e) => e.health.level === 'critical' || e.record.verificationStatus !== 'verified').length;
}

export function RoleSwitcher({ compact }: { compact?: boolean }) {
  const { role, setRole, toast } = useStartup();
  return (
    <SegmentedControl<RoleMode>
      ariaLabel="Chọn vai trò xem"
      size="sm"
      value={role}
      className={compact ? '[&_button]:!px-2.5 [&_button]:!text-[12px]' : undefined}
      onChange={(r) => {
        setRole(r);
        toast(ROLE_TOAST[r], 'info');
      }}
      options={[
        { value: 'manager', label: 'Cán bộ' },
        { value: 'youth', label: 'Thanh niên' },
        { value: 'public', label: 'Công khai' },
      ]}
    />
  );
}

export function Navbar() {
  const { view, setView } = useStartup();
  const opsBadge = useOpsBadge();
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <header className="no-print glass sticky top-0 z-50 !border-x-0 !border-t-0" style={{ boxShadow: 'var(--shadow-nav)' }}>
      <div className="mx-auto flex h-[52px] max-w-[1440px] items-center gap-3 px-3 sm:px-5">
        <button type="button" onClick={() => setView('overview')} className="flex shrink-0 items-center gap-2.5 rounded-full pr-2" aria-label="Về trang Tổng quan">
          <LogoMark size={28} />
          <span className="hidden text-[15px] font-semibold tracking-tight lg:inline">Khởi nghiệp Cần Thơ</span>
        </button>

        <nav aria-label="Điều hướng chính" className="mx-auto hidden items-center gap-1 md:flex">
          {NAV.map((n) => {
            const active = view === n.key;
            const badge = n.key === 'ops' ? opsBadge : 0;
            return (
              <button
                key={n.key}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setView(n.key)}
                className={cx('relative z-0 flex h-8 items-center gap-1.5 rounded-full px-3.5 text-[13.5px] transition-colors', active ? 'font-medium text-ink' : 'text-ink-2 hover:text-ink')}
              >
                {active && <motion.span layoutId="nav-pill" transition={SPRING} className="absolute inset-0 -z-10 rounded-full bg-black/[0.06]" />}
                {n.label}
                {!!badge && <span className="tnum rounded-full bg-coral px-1.5 text-[10.5px] font-semibold leading-[17px] text-white">{badge}</span>}
              </button>
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1.5 md:ml-0">
          <div className="hidden sm:block">
            <RoleSwitcher />
          </div>
          <div className="sm:hidden">
            <RoleSwitcher compact />
          </div>
          <div className="relative">
            <button
              type="button"
              aria-label="Cài đặt"
              aria-expanded={settingsOpen}
              onClick={() => setSettingsOpen((o) => !o)}
              className={cx('grid size-9 place-items-center rounded-full transition-colors', settingsOpen ? 'bg-black/10' : 'hover:bg-black/5')}
            >
              <Settings2 className="size-[18px]" />
            </button>
            <SettingsPopover open={settingsOpen} onClose={() => setSettingsOpen(false)} />
          </div>
        </div>
      </div>
    </header>
  );
}

export function MobileBottomBar() {
  const { view, setView } = useStartup();
  const opsBadge = useOpsBadge();
  return (
    <nav aria-label="Điều hướng chính" className="no-print fixed inset-x-3 bottom-[calc(10px+env(safe-area-inset-bottom))] z-50 md:hidden">
      <div className="glass flex items-stretch justify-between rounded-[26px] px-1.5 py-1.5 shadow-lift">
        {NAV.map((n) => {
          const active = view === n.key;
          const badge = n.key === 'ops' ? opsBadge : 0;
          return (
            <button
              key={n.key}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => setView(n.key)}
              className="relative z-0 flex flex-1 flex-col items-center gap-0.5 rounded-[20px] py-1.5"
            >
              {active && <motion.span layoutId="tab-pill" transition={SPRING} className="absolute inset-0 -z-10 rounded-[20px] bg-brand-soft" />}
              <span className="relative">
                <n.icon className={cx('size-[22px]', active ? 'text-brand' : 'text-ink-2')} />
                {!!badge && <span className="tnum absolute -right-2.5 -top-1.5 rounded-full bg-coral px-1 text-[10px] font-semibold leading-[15px] text-white">{badge}</span>}
              </span>
              <span className={cx('text-[10.5px] leading-tight', active ? 'font-semibold text-brand' : 'text-ink-2')}>{n.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
