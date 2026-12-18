const nf = new Intl.NumberFormat('vi-VN');
const nf1 = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });

export const DAY_MS = 86_400_000;

export const formatNumber = (n: number) => nf.format(Math.round(n));
export const formatDecimal = (n: number, digits = 1) => (digits === 2 ? nf2 : nf1).format(n);

/** 1250000000 → "1.250.000.000 đ" */
export const formatVND = (n: number) => `${nf.format(Math.round(n))} đ`;

/** Tiền gọn: "1,25 tỷ", "450 tr", "85 tr" */
export function formatMoneyShort(n: number): string {
  if (!n) return '0 đ';
  if (Math.abs(n) >= 1e9) return `${nf2.format(n / 1e9)} tỷ`;
  if (Math.abs(n) >= 1e6) return `${nf1.format(n / 1e6)} tr`;
  return formatVND(n);
}

export const formatPercent = (ratio: number, digits = 0) =>
  `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: digits }).format(ratio * 100)}%`;

export const formatKm = (km: number) => `${nf1.format(km)} km`;

/** "1.200.000" hoặc "1,2 tỷ"... → số; chỉ lấy chữ số. */
export const parseMoneyInput = (raw: string) => Number(raw.replace(/[^\d]/g, '')) || 0;
export const formatMoneyInput = (n: number) => (n ? nf.format(n) : '');

export function calcAge(dob: string, now = new Date()): number | null {
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return null;
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age;
}

export function ageGroup(age: number | null): string {
  if (age === null) return 'Chưa rõ';
  if (age <= 22) return '16–22';
  if (age <= 30) return '23–30';
  if (age <= 35) return '31–35';
  return '>35';
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' });

export const daysBetween = (fromIso: string, now = new Date()) =>
  Math.max(0, Math.floor((now.getTime() - new Date(fromIso).getTime()) / DAY_MS));

export function relativeDays(iso: string, now = new Date()): string {
  const d = daysBetween(iso, now);
  if (d === 0) return 'hôm nay';
  if (d === 1) return 'hôm qua';
  if (d < 30) return `${d} ngày trước`;
  if (d < 365) return `${Math.round(d / 30)} tháng trước`;
  return `${formatDecimal(d / 365)} năm trước`;
}

/** Chuẩn hóa để tìm kiếm không dấu: "Cần Thơ" → "can tho" */
export const normalizeVN = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();

/** Đầu số di động Việt Nam: 03x, 05x, 07x, 08x, 09x (cho phép +84, khoảng trắng, dấu chấm). */
export function isValidVNPhone(raw: string): boolean {
  const s = raw.replace(/[\s.\-()]/g, '').replace(/^\+84/, '0');
  return /^0(3|5|7|8|9)\d{8}$/.test(s);
}
export const phoneDigits = (raw: string) => raw.replace(/[\s.\-()]/g, '').replace(/^\+84/, '0');

export const todayStamp = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
