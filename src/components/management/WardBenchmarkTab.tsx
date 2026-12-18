import { Trophy } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Legend, PolarAngleAxis, PolarGrid, Radar, RadarChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useStartup } from '../../context/StartupContext';
import { RANK_CRITERIA, wardDistribution, wardMetrics, wardRanking, type RankCriterion, type WardMetrics } from '../../utils/analytics';
import { formatMoneyShort, formatPercent } from '../../utils/format';
import { GlassTooltip } from '../landing/BentoShowcase';
import { Chip, cx } from '../ui/primitives';

const COLORS = ['#0071E3', '#10B981', '#F59E0B'];
const ROWS: { key: keyof WardMetrics; label: string; fmt: (v: number) => string }[] = [
  { key: 'count', label: 'Số mô hình', fmt: (v) => String(v) },
  { key: 'verifiedRate', label: 'Tỷ lệ đã xác minh', fmt: (v) => formatPercent(v) },
  { key: 'investmentTotal', label: 'Tổng quy mô vốn', fmt: formatMoneyShort },
  { key: 'investmentAvg', label: 'Vốn trung bình/mô hình', fmt: formatMoneyShort },
  { key: 'borrowed', label: 'Đã vay NHCSXH', fmt: (v) => String(v) },
  { key: 'planned', label: 'Dự kiến vay NHCSXH', fmt: (v) => String(v) },
  { key: 'accessRate', label: 'Tỷ lệ tiếp cận vốn', fmt: (v) => formatPercent(v) },
  { key: 'employees', label: 'Việc làm tạo ra', fmt: (v) => String(v) },
  { key: 'healthAvg', label: 'Điểm sức khỏe TB', fmt: (v) => `${v}/100` },
  { key: 'onTimeRate', label: 'Cập nhật đúng hạn (≤90 ngày)', fmt: (v) => formatPercent(v) },
];

export function WardBenchmarkTab() {
  const { filtered, setFilters, setView } = useStartup();
  const wardsPresent = useMemo(() => wardDistribution(filtered), [filtered]);
  const [picked, setPicked] = useState<string[]>(() => wardsPresent.slice(0, 3).map((w) => w.ward));
  const [criterion, setCriterion] = useState<RankCriterion>('count');
  const sel = picked.filter((w) => wardsPresent.some((x) => x.ward === w));
  const metrics = sel.map((w) => wardMetrics(filtered, w));
  const ranking = wardRanking(filtered, criterion).slice(0, 10);
  const critMeta = RANK_CRITERIA.find((c) => c.key === criterion)!;
  const fmtRank = (m: WardMetrics) => ROWS.find((r) => r.key === criterion)!.fmt(m[criterion] as number);

  // chuẩn hóa 0–100 để đặt các chỉ số khác đơn vị lên cùng biểu đồ radar
  const radar = useMemo(() => {
    const maxOf = (k: keyof WardMetrics) => Math.max(1e-9, ...metrics.map((m) => m[k] as number));
    const axes: [keyof WardMetrics, string, boolean][] = [
      ['count', 'Số mô hình', false],
      ['investmentTotal', 'Quy mô vốn', false],
      ['employees', 'Việc làm', false],
      ['accessRate', 'Tiếp cận vốn', true],
      ['healthAvg', 'Sức khỏe', true],
      ['onTimeRate', 'Đúng hạn', true],
      ['verifiedRate', 'Xác minh', true],
    ];
    return axes.map(([k, label, isRate]) => {
      const row: Record<string, string | number> = { axis: label };
      metrics.forEach((m) => {
        const v = m[k] as number;
        row[m.ward] = Math.round(k === 'healthAvg' ? v : isRate ? v * 100 : (v / maxOf(k)) * 100);
      });
      return row;
    });
  }, [metrics]);

  const toggle = (w: string) =>
    setPicked((p) => (p.includes(w) ? p.filter((x) => x !== w) : p.length >= 3 ? [...p.slice(1), w] : [...p, w]));

  return (
    <div className="space-y-5">
      <div className="rounded-[22px] bg-white p-4 shadow-tile sm:p-5">
        <p className="text-[14px] font-medium">Chọn 2–3 Xã/Phường để đặt cạnh nhau <span className="font-normal text-ink-3">(theo bộ lọc hiện tại)</span></p>
        <div className="mt-3 flex flex-wrap gap-2">
          {wardsPresent.map((w) => (
            <Chip key={w.ward} active={sel.includes(w.ward)} onClick={() => toggle(w.ward)}>
              {w.ward} <span className="tnum text-ink-3">{w.count}</span>
            </Chip>
          ))}
        </div>
      </div>

      {sel.length < 2 ? (
        <p className="rounded-[22px] bg-white px-5 py-8 text-center text-[15px] text-ink-2 shadow-tile">Hãy chọn ít nhất 2 xã/phường để so sánh.</p>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr]">
          <div className="relative overflow-x-auto rounded-[22px] bg-white shadow-tile">
            <table className="w-full min-w-[520px] text-[14px]">
              <thead>
                <tr className="border-b border-hair text-left text-[13px] text-ink-2">
                  <th className="px-4 py-3 font-medium">Chỉ tiêu</th>
                  {metrics.map((m, i) => (
                    <th key={m.ward} className="px-4 py-3 text-right font-semibold" style={{ color: COLORS[i] }}>{m.ward}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-hair">
                {ROWS.map((r) => {
                  const vals = metrics.map((m) => m[r.key] as number);
                  const best = Math.max(...vals);
                  return (
                    <tr key={r.key}>
                      <td className="px-4 py-2.5 text-ink-2">{r.label}</td>
                      {metrics.map((m) => {
                        const v = m[r.key] as number;
                        return (
                          <td key={m.ward} className={cx('tnum px-4 py-2.5 text-right', v === best && vals.filter((x) => x === best).length < vals.length && 'font-semibold text-[#15803D]')}>
                            {r.fmt(v)}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="rounded-[22px] bg-white p-4 shadow-tile">
            <p className="text-[14px] font-medium">Hồ sơ năng lực địa bàn</p>
            <p className="text-[12px] text-ink-3">Các chỉ số quy về thang 0–100 để so sánh hình dạng</p>
            <div className="h-[320px]">
              <ResponsiveContainer>
                <RadarChart data={radar} outerRadius="72%">
                  <PolarGrid stroke="rgba(0,0,0,0.08)" />
                  <PolarAngleAxis dataKey="axis" tick={{ fontSize: 12, fill: '#6E6E73' }} />
                  {metrics.map((m, i) => (
                    <Radar key={m.ward} name={m.ward} dataKey={m.ward} stroke={COLORS[i]} fill={COLORS[i]} fillOpacity={0.14} strokeWidth={2} />
                  ))}
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12.5 }} />
                  <Tooltip content={<GlassTooltip />} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-[22px] bg-white p-4 shadow-tile sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-[15px] font-semibold"><Trophy className="size-4 text-amber" /> Bảng xếp hạng nhanh Xã/Phường</p>
          <select className="field !w-auto !py-2 !pl-3 !pr-8 !text-[14px]" aria-label="Tiêu chí xếp hạng" value={criterion} onChange={(e) => setCriterion(e.target.value as RankCriterion)}>
            {RANK_CRITERIA.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
          </select>
        </div>
        <ol className="mt-3 divide-y divide-hair">
          {ranking.map((m, i) => (
            <li key={m.ward} className="flex items-center gap-3 py-2.5">
              <span className={cx('tnum grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-bold', i === 0 ? 'bg-amber text-white' : i < 3 ? 'bg-amber-soft text-[#B45309]' : 'bg-black/[0.05] text-ink-2')}>{i + 1}</span>
              <button type="button" className="min-w-0 flex-1 truncate text-left text-[14.5px] hover:text-brand" onClick={() => { setFilters({ ward: m.ward }); setView('stats'); }}>
                {m.ward}
              </button>
              <span className="tnum text-[14px] font-semibold">{fmtRank(m)}</span>
              <span className="tnum w-20 text-right text-[12px] text-ink-3">{m.count} mô hình</span>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-[12px] text-ink-3">Xếp theo “{critMeta.label}”, cùng giá trị thì ưu tiên địa bàn nhiều mô hình hơn. Bấm tên để lọc màn hình Thống kê.</p>
      </div>
    </div>
  );
}
