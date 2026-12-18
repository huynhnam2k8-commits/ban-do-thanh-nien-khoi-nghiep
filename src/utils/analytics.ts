import {
  ACTIVITY_COLORS,
  ACTIVITY_LABELS,
  ACTIVITY_STATUSES,
  DIFFICULTY_TAGS,
  INVESTMENT_BANDS,
  LOAN_LABELS,
  LOAN_STATUSES,
  SECTOR_COLORS,
  SECTOR_SHORT,
  SECTORS,
  SUPPORT_NEED_TAGS,
  investmentBandOf,
} from '../data/constants';
import type { EnrichedRecord, FilterState, LatLng, RoleMode, StartupRecord } from '../types/startup';
import { DAY_MS, formatMoneyShort, formatPercent, normalizeVN } from './format';
import { haversineKm } from './geo';
import { computeHealthScore } from './healthScore';
import { isComplementSector } from './matching';

/* ===== Làm giàu & phân quyền ===== */
export function enrichRecord(record: StartupRecord, now = new Date()): EnrichedRecord {
  const latest = record.snapshots[record.snapshots.length - 1];
  return {
    record,
    latest,
    data: latest.data,
    health: computeHealthScore(record, now),
    daysSinceUpdate: Math.max(0, Math.floor((now.getTime() - new Date(latest.recordedAt).getTime()) / DAY_MS)),
  };
}

/** Cán bộ thấy tất cả; người khác chỉ thấy hồ sơ đã xác minh và cho phép công khai (thanh niên thấy thêm hồ sơ của mình). */
export const isVisibleForRole = (e: EnrichedRecord, role: RoleMode, myIds: string[]) =>
  role === 'manager' || (role === 'youth' && myIds.includes(e.record.id)) || (e.record.verificationStatus === 'verified' && e.record.isPublicListed);

/** SĐT, ngày sinh, địa chỉ chi tiết, khoản vay, điểm sức khỏe: chỉ cán bộ và chính chủ hồ sơ. */
export const canSeeSensitive = (e: EnrichedRecord, role: RoleMode, myIds: string[]) =>
  role === 'manager' || (role === 'youth' && myIds.includes(e.record.id));

/* ===== Bộ lọc dùng chung ===== */
export function applyFilters(items: EnrichedRecord[], f: FilterState, myLocation: LatLng | null): EnrichedRecord[] {
  const q = normalizeVN(f.searchQuery);
  return items.filter((e) => {
    const d = e.data;
    if (q && !normalizeVN(`${d.modelName} ${d.fullName} ${d.products} ${d.ward} ${d.sector}`).includes(q)) return false;
    if (f.ward !== 'all' && d.ward !== f.ward) return false;
    if (f.sector !== 'all' && d.sector !== f.sector) return false;
    if (f.status !== 'all' && d.activityStatus !== f.status) return false;
    if (f.loanStatus !== 'all' && d.nhcsxhLoan.status !== f.loanStatus) return false;
    if (f.investmentBand !== 'all' && investmentBandOf(d.investmentAmount) !== f.investmentBand) return false;
    if (f.difficultyTag !== 'all' && !d.difficultyTags.includes(f.difficultyTag)) return false;
    if (f.supportNeedTag !== 'all' && !d.supportNeeds.includes(f.supportNeedTag)) return false;
    if (f.healthLevel !== 'all' && e.health.level !== f.healthLevel) return false;
    if (f.verificationStatus !== 'all' && e.record.verificationStatus !== f.verificationStatus) return false;
    if (f.onlyPriority && !e.record.isFlaggedPriority) return false;
    if (f.onlyStale90Days && !e.health.isStale90Days) return false;
    if (f.nearMeRadiusKm && myLocation && haversineKm(myLocation, d.coordinates) > f.nearMeRadiusKm) return false;
    return true;
  });
}

/* ===== KPI ===== */
export interface Kpis {
  total: number;
  totalAll: number;
  verified: number;
  investmentTotal: number;
  investmentAvg: number;
  borrowedCount: number;
  plannedCount: number;
  borrowedAmount: number;
  plannedAmount: number;
  employees: number;
  youthEmployees: number;
  healthAvg: number;
  healthy: number;
  watch: number;
  critical: number;
  updates30: number;
  stale90: number;
}

export function computeKpis(items: EnrichedRecord[], totalAll: number, now = new Date()): Kpis {
  const k: Kpis = {
    total: items.length, totalAll, verified: 0, investmentTotal: 0, investmentAvg: 0,
    borrowedCount: 0, plannedCount: 0, borrowedAmount: 0, plannedAmount: 0,
    employees: 0, youthEmployees: 0, healthAvg: 0, healthy: 0, watch: 0, critical: 0, updates30: 0, stale90: 0,
  };
  let healthSum = 0;
  for (const e of items) {
    const d = e.data;
    if (e.record.verificationStatus === 'verified') k.verified++;
    k.investmentTotal += d.investmentAmount;
    if (d.nhcsxhLoan.status === 'borrowed') { k.borrowedCount++; k.borrowedAmount += d.nhcsxhLoan.amount ?? 0; }
    if (d.nhcsxhLoan.status === 'planned') { k.plannedCount++; k.plannedAmount += d.nhcsxhLoan.amount ?? 0; }
    k.employees += d.totalEmployees ?? 0;
    k.youthEmployees += d.youthEmployees ?? 0;
    healthSum += e.health.score;
    k[e.health.level]++;
    if (e.health.isStale90Days) k.stale90++;
    k.updates30 += e.record.snapshots.filter((s) => now.getTime() - new Date(s.recordedAt).getTime() <= 30 * DAY_MS).length;
  }
  k.investmentAvg = items.length ? k.investmentTotal / items.length : 0;
  k.healthAvg = items.length ? Math.round(healthSum / items.length) : 0;
  return k;
}

/* ===== Dữ liệu biểu đồ ===== */
export function wardDistribution(items: EnrichedRecord[]) {
  const m = new Map<string, { ward: string; count: number; investment: number }>();
  for (const e of items) {
    const w = m.get(e.data.ward) ?? { ward: e.data.ward, count: 0, investment: 0 };
    w.count++;
    w.investment += e.data.investmentAmount;
    m.set(e.data.ward, w);
  }
  return [...m.values()].sort((a, b) => b.count - a.count || b.investment - a.investment);
}

export const sectorDistribution = (items: EnrichedRecord[]) =>
  SECTORS.map((s) => ({ sector: s, short: SECTOR_SHORT[s], color: SECTOR_COLORS[s], count: items.filter((e) => e.data.sector === s).length })).filter((x) => x.count > 0);

export const loanSummary = (items: EnrichedRecord[]) =>
  LOAN_STATUSES.map((s) => {
    const list = items.filter((e) => e.data.nhcsxhLoan.status === s);
    return { status: s, label: LOAN_LABELS[s], count: list.length, amountTr: Math.round(list.reduce((t, e) => t + (e.data.nhcsxhLoan.amount ?? 0), 0) / 1e6) };
  });

export const investmentBandDist = (items: EnrichedRecord[]) =>
  INVESTMENT_BANDS.map((b) => ({ key: b.key, label: b.label, count: items.filter((e) => investmentBandOf(e.data.investmentAmount) === b.key).length }));

export const statusDist = (items: EnrichedRecord[]) =>
  ACTIVITY_STATUSES.map((s) => ({ status: s, label: ACTIVITY_LABELS[s], color: ACTIVITY_COLORS[s], count: items.filter((e) => e.data.activityStatus === s).length }));

function topTags(items: EnrichedRecord[], all: string[], pick: (e: EnrichedRecord) => string[], n: number) {
  return all
    .map((tag) => ({ tag, count: items.filter((e) => pick(e).includes(tag)).length }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, n);
}
export const topDifficulties = (items: EnrichedRecord[], n = 6) => topTags(items, DIFFICULTY_TAGS, (e) => e.data.difficultyTags, n);
export const topSupportNeeds = (items: EnrichedRecord[], n = 6) => topTags(items, SUPPORT_NEED_TAGS, (e) => e.data.supportNeeds, n);

/** Số mô hình & tổng vốn tích lũy theo tháng, dựng lại từ lịch sử snapshots. */
export function growthTimeline(items: EnrichedRecord[], now = new Date(), months = 8) {
  const out: { month: string; models: number; investmentTy: number }[] = [];
  for (let i = months - 1; i >= 0; i--) {
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59);
    const cut = Math.min(end.getTime(), now.getTime());
    let models = 0;
    let inv = 0;
    for (const e of items) {
      if (new Date(e.record.createdAt).getTime() > cut) continue;
      models++;
      const snap = [...e.record.snapshots].reverse().find((s) => new Date(s.recordedAt).getTime() <= cut) ?? e.record.snapshots[0];
      inv += snap.data.investmentAmount;
    }
    out.push({ month: `T${end.getMonth() + 1}/${String(end.getFullYear()).slice(2)}`, models, investmentTy: Math.round((inv / 1e9) * 100) / 100 });
  }
  return out;
}

/* ===== Nhận định nhanh tự động ===== */
export function smartInsights(items: EnrichedRecord[]): string[] {
  if (!items.length) return ['Không có hồ sơ nào khớp bộ lọc hiện tại. Hãy nới bớt điều kiện lọc.'];
  const out: string[] = [];
  const wards = wardDistribution(items);
  const top = wards[0];
  out.push(
    `${top.ward} dẫn đầu với ${top.count} mô hình (${formatPercent(top.count / items.length)} số hồ sơ đang xem), tổng vốn đầu tư ${formatMoneyShort(top.investment)}.`,
  );
  const loans = loanSummary(items);
  const planned = loans.find((l) => l.status === 'planned')!;
  const borrowed = loans.find((l) => l.status === 'borrowed')!;
  if (planned.count || borrowed.count) {
    out.push(
      `${planned.count} thanh niên dự kiến vay NHCSXH, tổng nhu cầu khoảng ${formatMoneyShort(planned.amountTr * 1e6)}; ${borrowed.count} hồ sơ đã vay với tổng ${formatMoneyShort(borrowed.amountTr * 1e6)}.`,
    );
  }
  const diffs = topDifficulties(items, 2);
  if (diffs.length) {
    out.push(
      `Nút thắt phổ biến nhất là “${diffs[0].tag}” (${diffs[0].count}/${items.length} hồ sơ)${diffs[1] ? `, tiếp theo là “${diffs[1].tag}”` : ''}.`,
    );
  }
  const critical = items.filter((e) => e.health.level === 'critical').length;
  const stale = items.filter((e) => e.health.isStale90Days).length;
  if (critical || stale) {
    out.push(`Cần ưu tiên: ${critical} mô hình ở mức cảnh báo đỏ, ${stale} hồ sơ quá 90 ngày chưa cập nhật. Nên xếp lịch đi thực địa sớm.`);
  } else {
    out.push('Chưa có mô hình nào ở mức cảnh báo đỏ trong nhóm đang xem.');
  }
  return out;
}

/* ===== Cảnh báo sớm ===== */
export function warningSummary(e: EnrichedRecord): string {
  const d = e.data;
  const parts: string[] = [];
  if (d.activityStatus === 'paused' || d.activityStatus === 'closed') parts.push(ACTIVITY_LABELS[d.activityStatus]);
  if (e.daysSinceUpdate > 90) parts.push(`${e.daysSinceUpdate} ngày chưa cập nhật`);
  if (d.difficultyTags[0]) parts.push(d.difficultyTags[0].toLowerCase());
  if (d.nhcsxhLoan.status === 'borrowed' && (d.activityStatus === 'paused' || d.activityStatus === 'closed')) parts.push('đang có dư nợ NHCSXH');
  if (parts.length < 3 && d.profitStatus === 'investing') parts.push('chưa có lãi');
  if (parts.length < 3 && d.difficultyTags.length >= 3) parts.push(`${d.difficultyTags.length} khó khăn cùng lúc`);
  const s = parts.join(' + ');
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Cần theo dõi thêm';
}

export const earlyWarnings = (items: EnrichedRecord[]) =>
  items.filter((e) => e.health.level !== 'healthy').sort((a, b) => a.health.score - b.health.score || b.daysSinceUpdate - a.daysSinceUpdate);

/* ===== Phân tích bán kính ===== */
export interface RadiusInsight {
  total: number;
  sameSector: number;
  complementary: number;
  employees: number;
  investment: number;
  ids: string[];
}

export function radiusInsight(center: LatLng, items: EnrichedRecord[], radiusKm: number, centerItem?: EnrichedRecord): RadiusInsight {
  const inside = items.filter((e) => e.record.id !== centerItem?.record.id && haversineKm(center, e.data.coordinates) <= radiusKm);
  const res: RadiusInsight = { total: inside.length, sameSector: 0, complementary: 0, employees: 0, investment: 0, ids: inside.map((e) => e.record.id) };
  for (const e of [...inside, ...(centerItem ? [centerItem] : [])]) {
    res.employees += e.data.totalEmployees ?? 0;
    res.investment += e.data.investmentAmount;
  }
  if (centerItem) {
    const needs = centerItem.data.ecosystemNeeds ?? [];
    const offers = centerItem.data.ecosystemOffers ?? [];
    for (const e of inside) {
      if (e.data.sector === centerItem.data.sector) res.sameSector++;
      const tagMatch = needs.some((t) => e.data.ecosystemOffers?.includes(t)) || offers.some((t) => e.data.ecosystemNeeds?.includes(t));
      if (tagMatch || isComplementSector(centerItem, e)) res.complementary++;
    }
  }
  return res;
}

/* ===== Nhật ký hoạt động gộp ===== */
export interface ActivityEvent {
  id: string;
  date: string;
  kind: 'new' | 'update' | 'support';
  title: string;
  subtitle: string;
  recordId: string;
}

export function activityFeed(items: EnrichedRecord[], n = 6): ActivityEvent[] {
  const ev: ActivityEvent[] = [];
  for (const e of items) {
    for (const s of e.record.snapshots) {
      ev.push({
        id: s.snapshotId,
        date: s.recordedAt,
        kind: s.version === 1 ? 'new' : 'update',
        title: s.version === 1 ? `Khai báo mới: ${s.data.modelName}` : `Cập nhật lần ${s.version}: ${s.data.modelName}`,
        subtitle: s.updatedBy === 'manager' ? `Cán bộ nhập hộ • ${s.data.ward}` : `Thanh niên tự cập nhật • ${s.data.ward}`,
        recordId: e.record.id,
      });
    }
    for (const l of e.record.supportLogs) {
      ev.push({ id: l.logId, date: l.createdAt, kind: 'support', title: `${l.category}: ${e.data.modelName}`, subtitle: `${l.officerName} • ${l.outcome ?? 'Đang xử lý'}`, recordId: e.record.id });
    }
  }
  return ev.sort((a, b) => b.date.localeCompare(a.date)).slice(0, n);
}

/* ===== So sánh & xếp hạng Xã/Phường ===== */
export interface WardMetrics {
  ward: string;
  count: number;
  verifiedRate: number;
  investmentTotal: number;
  investmentAvg: number;
  borrowed: number;
  planned: number;
  accessRate: number; // tỷ lệ mô hình đã tiếp cận vốn NHCSXH
  employees: number;
  healthAvg: number;
  onTimeRate: number; // cập nhật trong 90 ngày
}

export function wardMetrics(items: EnrichedRecord[], ward: string): WardMetrics {
  const list = items.filter((e) => e.data.ward === ward);
  const n = list.length || 1;
  const sum = (f: (e: EnrichedRecord) => number) => list.reduce((t, e) => t + f(e), 0);
  const borrowed = list.filter((e) => e.data.nhcsxhLoan.status === 'borrowed').length;
  return {
    ward,
    count: list.length,
    verifiedRate: list.filter((e) => e.record.verificationStatus === 'verified').length / n,
    investmentTotal: sum((e) => e.data.investmentAmount),
    investmentAvg: sum((e) => e.data.investmentAmount) / n,
    borrowed,
    planned: list.filter((e) => e.data.nhcsxhLoan.status === 'planned').length,
    accessRate: borrowed / n,
    employees: sum((e) => e.data.totalEmployees ?? 0),
    healthAvg: Math.round(sum((e) => e.health.score) / n),
    onTimeRate: list.filter((e) => !e.health.isStale90Days).length / n,
  };
}

export type RankCriterion = 'count' | 'investmentTotal' | 'employees' | 'healthAvg' | 'accessRate' | 'onTimeRate' | 'verifiedRate';
export const RANK_CRITERIA: { key: RankCriterion; label: string }[] = [
  { key: 'count', label: 'Số mô hình' },
  { key: 'investmentTotal', label: 'Tổng vốn đầu tư' },
  { key: 'employees', label: 'Việc làm tạo ra' },
  { key: 'healthAvg', label: 'Điểm sức khỏe TB' },
  { key: 'accessRate', label: 'Tỷ lệ tiếp cận vốn' },
  { key: 'onTimeRate', label: 'Cập nhật đúng hạn' },
  { key: 'verifiedRate', label: 'Tỷ lệ đã xác minh' },
];

export function wardRanking(items: EnrichedRecord[], criterion: RankCriterion): WardMetrics[] {
  const wards = [...new Set(items.map((e) => e.data.ward))];
  return wards.map((w) => wardMetrics(items, w)).sort((a, b) => b[criterion] - a[criterion] || b.count - a.count);
}
