import { ACTIVITY_LABELS, ACTIVITY_RANK, LOAN_LABELS, PROFIT_LABELS, REVENUE_BANDS } from '../data/constants';
import type { StartupSnapshotData } from '../types/startup';
import { formatKm, formatMoneyShort, formatPercent } from './format';
import { haversineKm } from './geo';

export type DiffTone = 'up' | 'down' | 'neutral';
export interface DiffItem {
  label: string;
  from?: string;
  to?: string;
  detail?: string;
  tone: DiffTone;
}

const PROFIT_ORDER = { investing: 0, breakeven: 1, profitable: 2 } as const;
const toneOf = (delta: number): DiffTone => (delta > 0 ? 'up' : delta < 0 ? 'down' : 'neutral');

function listDiff(label: string, a: string[] = [], b: string[] = [], addedIsGood: boolean | null): DiffItem[] {
  const added = b.filter((x) => !a.includes(x));
  const removed = a.filter((x) => !b.includes(x));
  const out: DiffItem[] = [];
  if (added.length) out.push({ label, detail: `Thêm: ${added.join(', ')}`, tone: addedIsGood === null ? 'neutral' : addedIsGood ? 'up' : 'down' });
  if (removed.length) out.push({ label, detail: `Bớt: ${removed.join(', ')}`, tone: addedIsGood === null ? 'neutral' : addedIsGood ? 'down' : 'up' });
  return out;
}

/** So sánh hai lần cập nhật, chỉ ra từng trường thay đổi (tăng/giảm/đổi). */
export function diffSnapshots(prev: StartupSnapshotData, next: StartupSnapshotData): DiffItem[] {
  const out: DiffItem[] = [];

  if (prev.activityStatus !== next.activityStatus) {
    out.push({
      label: 'Trạng thái',
      from: ACTIVITY_LABELS[prev.activityStatus],
      to: ACTIVITY_LABELS[next.activityStatus],
      tone: toneOf(ACTIVITY_RANK[next.activityStatus] - ACTIVITY_RANK[prev.activityStatus]),
    });
  }
  if (prev.investmentAmount !== next.investmentAmount) {
    const pct = prev.investmentAmount ? (next.investmentAmount - prev.investmentAmount) / prev.investmentAmount : 1;
    out.push({
      label: 'Quy mô vốn',
      from: formatMoneyShort(prev.investmentAmount),
      to: formatMoneyShort(next.investmentAmount),
      detail: `${pct > 0 ? '+' : ''}${formatPercent(pct)}`,
      tone: toneOf(next.investmentAmount - prev.investmentAmount),
    });
  }
  if (prev.profitStatus !== next.profitStatus && next.profitStatus) {
    out.push({
      label: 'Tài chính',
      from: prev.profitStatus ? PROFIT_LABELS[prev.profitStatus] : 'Chưa khai',
      to: PROFIT_LABELS[next.profitStatus],
      tone: prev.profitStatus ? toneOf(PROFIT_ORDER[next.profitStatus] - PROFIT_ORDER[prev.profitStatus]) : 'neutral',
    });
  }
  if (prev.monthlyRevenueBand !== next.monthlyRevenueBand && next.monthlyRevenueBand) {
    out.push({
      label: 'Doanh thu/tháng',
      from: prev.monthlyRevenueBand ?? 'Chưa khai',
      to: next.monthlyRevenueBand,
      tone: toneOf(REVENUE_BANDS.indexOf(next.monthlyRevenueBand) - REVENUE_BANDS.indexOf(prev.monthlyRevenueBand ?? '')),
    });
  }
  if (prev.nhcsxhLoan.status !== next.nhcsxhLoan.status) {
    out.push({ label: 'Vay NHCSXH', from: LOAN_LABELS[prev.nhcsxhLoan.status], to: LOAN_LABELS[next.nhcsxhLoan.status], tone: 'neutral' });
  } else if ((prev.nhcsxhLoan.amount ?? 0) !== (next.nhcsxhLoan.amount ?? 0)) {
    out.push({ label: 'Số tiền vay', from: formatMoneyShort(prev.nhcsxhLoan.amount ?? 0), to: formatMoneyShort(next.nhcsxhLoan.amount ?? 0), tone: 'neutral' });
  }
  for (const [key, label] of [['totalEmployees', 'Tổng lao động'], ['youthEmployees', 'Lao động thanh niên']] as const) {
    const a = prev[key] ?? 0;
    const b = next[key] ?? 0;
    if (a !== b) out.push({ label, from: String(a), to: String(b), tone: toneOf(b - a) });
  }
  out.push(...listDiff('Chứng nhận', prev.certifications, next.certifications, true));
  out.push(...listDiff('Khó khăn', prev.difficultyTags, next.difficultyTags, false));
  out.push(...listDiff('Kênh bán hàng', prev.salesChannels, next.salesChannels, true));
  out.push(...listDiff('Nhu cầu hỗ trợ', prev.supportNeeds, next.supportNeeds, null));

  for (const [key, label] of [['modelName', 'Tên mô hình'], ['sector', 'Lĩnh vực'], ['products', 'Sản phẩm'], ['ward', 'Xã/Phường']] as const) {
    if (prev[key] !== next[key]) out.push({ label, from: prev[key], to: next[key], tone: 'neutral' });
  }
  const moved = haversineKm(prev.coordinates, next.coordinates);
  if (moved > 0.05) out.push({ label: 'Vị trí ghim', detail: `Dời ${formatKm(moved)}`, tone: 'neutral' });
  if (prev.phone !== next.phone) out.push({ label: 'Số liên hệ', detail: 'Đã đổi số điện thoại', tone: 'neutral' });
  return out;
}
