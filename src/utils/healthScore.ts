import { ACTIVITY_LABELS, ACTIVITY_RANK } from '../data/constants';
import type { HealthScoreResult, StartupRecord } from '../types/startup';
import { DAY_MS } from './format';

const STATUS_POINTS = { thriving: 20, maintaining: 8, idea: 0, paused: -25, closed: -45 } as const;
const PROFIT_POINTS = { profitable: 12, breakeven: 4, investing: -4 } as const;
const PROFIT_TEXT = { profitable: 'Có lãi', breakeven: 'Hòa vốn', investing: 'Chưa có lãi' } as const;

/** Lý do dạng "+20: …" / "−8: …" để hiển thị minh bạch và tô màu. */
const reason = (pts: number, text: string) => `${pts > 0 ? '+' : pts < 0 ? '−' : '±'}${Math.abs(pts)}: ${text}`;

export function parseReason(r: string): { points: number; text: string } {
  const m = r.match(/^([+−±-])(\d+): (.*)$/);
  if (!m) return { points: 0, text: r };
  const n = Number(m[2]);
  return { points: m[1] === '+' ? n : m[1] === '±' ? 0 : -n, text: m[3] };
}

/**
 * Chấm điểm sức khỏe mô hình 0–100 theo quy tắc minh bạch (đặc tả mục 6.1).
 * Hàm thuần: cùng đầu vào → cùng kết quả.
 */
export function computeHealthScore(record: StartupRecord, now: Date = new Date()): HealthScoreResult {
  const snaps = record.snapshots;
  const latest = snaps[snaps.length - 1];
  const prev = snaps.length > 1 ? snaps[snaps.length - 2] : undefined;
  const d = latest.data;
  const reasons: string[] = [reason(60, 'Điểm nền')];
  let score = 60;
  const add = (pts: number, text: string) => {
    score += pts;
    reasons.push(reason(pts, text));
  };

  add(STATUS_POINTS[d.activityStatus], `Trạng thái: ${ACTIVITY_LABELS[d.activityStatus]}`);
  if (d.profitStatus) add(PROFIT_POINTS[d.profitStatus], `Tài chính: ${PROFIT_TEXT[d.profitStatus]}`);

  if (prev) {
    if (d.investmentAmount > prev.data.investmentAmount) add(6, 'Quy mô vốn tăng so với lần cập nhật trước');
    if (ACTIVITY_RANK[d.activityStatus] > ACTIVITY_RANK[prev.data.activityStatus]) add(8, 'Trạng thái hoạt động cải thiện');
  }

  const nDiff = d.difficultyTags.length;
  if (nDiff >= 5) add(-15, `Gặp ${nDiff} khó khăn cùng lúc`);
  else if (nDiff >= 3) add(-8, `Gặp ${nDiff} khó khăn cùng lúc`);

  const days = Math.floor((now.getTime() - new Date(latest.recordedAt).getTime()) / DAY_MS);
  if (days > 180) add(-20, `${days} ngày chưa cập nhật (quá 180 ngày)`);
  else if (days > 90) add(-12, `${days} ngày chưa cập nhật (quá 90 ngày)`);

  const resolvedRecently = record.supportLogs.some(
    (l) => l.outcome === 'Đã giải quyết' && now.getTime() - new Date(l.createdAt).getTime() <= 90 * DAY_MS,
  );
  if (resolvedRecently) add(4, 'Vừa được Đoàn – Hội hỗ trợ giải quyết vướng mắc');

  score = Math.max(0, Math.min(100, Math.round(score)));
  const level = score >= 75 ? 'healthy' : score >= 50 ? 'watch' : 'critical';
  return { score, level, reasons, isStale90Days: days > 90 };
}
