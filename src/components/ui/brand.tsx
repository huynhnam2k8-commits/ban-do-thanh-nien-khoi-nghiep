import {
  Cpu,
  GraduationCap,
  Leaf,
  Mountain,
  Package,
  Scissors,
  ShoppingBag,
  Utensils,
  Wheat,
  type LucideIcon,
} from 'lucide-react';
import { SECTOR_COLORS } from '../../data/constants';
import type { StartupSector } from '../../types/startup';
import { cx } from './primitives';

export const SECTOR_ICONS: Record<StartupSector, LucideIcon> = {
  'Nông nghiệp công nghệ cao': Leaf,
  'Chế biến thực phẩm – OCOP': Wheat,
  'F&B – Ẩm thực': Utensils,
  'Thương mại – Bán lẻ': ShoppingBag,
  'Du lịch sinh thái – Văn hóa': Mountain,
  'Công nghệ – Dịch vụ số': Cpu,
  'Thủ công mỹ nghệ': Scissors,
  'Dịch vụ – Sức khỏe – Giáo dục': GraduationCap,
  Khác: Package,
};

export function SectorIcon({ sector, className }: { sector: StartupSector; className?: string }) {
  const I = SECTOR_ICONS[sector];
  return <I className={className} style={{ color: SECTOR_COLORS[sector] }} aria-hidden />;
}

/** Ô biểu tượng lĩnh vực (thay ảnh bìa khi hồ sơ chưa có ảnh). */
export function SectorTile({ sector, size = 44, className }: { sector: StartupSector; size?: number; className?: string }) {
  const I = SECTOR_ICONS[sector];
  const c = SECTOR_COLORS[sector];
  return (
    <span
      className={cx('grid shrink-0 place-items-center rounded-[14px]', className)}
      style={{ width: size, height: size, background: `linear-gradient(140deg, ${c}26, ${c}10)`, color: c }}
      aria-hidden
    >
      <I style={{ width: size * 0.48, height: size * 0.48 }} />
    </span>
  );
}

/** Logo: ghim bản đồ + mầm xanh trong vòng tròn xanh Đoàn. */
export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <linearGradient id="lg-brand" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0071E3" />
          <stop offset="0.6" stopColor="#0EA5E9" />
          <stop offset="1" stopColor="#10B981" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="31" fill="url(#lg-brand)" />
      <path d="M32 13c-8 0-14 6-14 13.6C18 37 32 51 32 51s14-14 14-24.4C46 19 40 13 32 13Z" fill="#fff" />
      <path d="M32 36V27" stroke="#16A34A" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M32 29c0-4 3-6.5 7-6.5 0 4-3 6.5-7 6.5Z" fill="#16A34A" />
      <path d="M32 31c0-3.2-2.4-5.2-5.6-5.2 0 3.2 2.4 5.2 5.6 5.2Z" fill="#34C759" />
    </svg>
  );
}
