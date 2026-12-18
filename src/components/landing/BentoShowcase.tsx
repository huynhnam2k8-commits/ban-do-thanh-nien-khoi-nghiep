import { motion } from 'framer-motion';
import { ClipboardPen, Flame, HeartHandshake, RefreshCw } from 'lucide-react';
import { useMemo } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useStartup } from '../../context/StartupContext';
import { HEALTH_META, LOAN_COLORS } from '../../data/constants';
import { activityFeed, computeKpis, loanSummary, sectorDistribution, topDifficulties } from '../../utils/analytics';
import { formatMoneyShort, formatPercent, relativeDays } from '../../utils/format';
import { clusterDocsSync, toTextDocs } from '../../utils/textClustering';
import { Card, EASE, HealthRing, cx } from '../ui/primitives';

export const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.16 },
  transition: { duration: 0.8, ease: EASE },
} as const;

export function GlassTooltip({ active, payload }: { active?: boolean; payload?: { name?: string; value?: number | string; payload?: Record<string, unknown> }[] }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass rounded-[14px] px-3 py-2 text-[13px] shadow-lift">
      {payload.map((p, i) => (
        <p key={i} className="tnum">
          <span className="text-ink-2">{p.name}: </span>
          <b>{p.value}</b>
        </p>
      ))}
    </div>
  );
}

export function BentoShowcase() {
  const { visible, role, openRecord, setView, setFilters } = useStartup();
  const k = computeKpis(visible, visible.length);
  const sectors = sectorDistribution(visible);
  const loans = loanSummary(visible);
  const diffs = topDifficulties(visible, 3);
  const topTheme = useMemo(() => clusterDocsSync(toTextDocs(visible))[0], [visible]);
  const feed = activityFeed(visible, 6).filter((ev) => role !== 'public' || ev.kind !== 'support').slice(0, 4);

  return (
    <section className="bg-canvas py-12 sm:py-24">
      <div className="mx-auto max-w-[1180px] px-5">
        <motion.div {...reveal} className="max-w-[720px]">
          <h2 className="text-section">Toàn cảnh trong một màn hình.</h2>
          <p className="mt-3 text-[17px] text-ink-2 sm:text-[19px]">Mọi con số dưới đây tính trực tiếp từ hồ sơ đang lưu và đổi ngay khi có khai báo hoặc cập nhật mới.</p>
        </motion.div>

        <motion.div {...reveal} className="mt-10 grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-12">
          {/* Cơ cấu lĩnh vực */}
          <Card className="p-6 sm:p-7 lg:col-span-7">
            <p className="text-[13px] font-medium text-ink-2">Cơ cấu lĩnh vực khởi nghiệp</p>
            <div className="mt-2 grid items-center gap-4 sm:grid-cols-[220px_1fr]">
              <div className="relative mx-auto h-[220px] w-[220px]">
                <ResponsiveContainer>
                  <PieChart>
                    <Pie data={sectors} dataKey="count" nameKey="short" innerRadius={70} outerRadius={104} paddingAngle={2} cornerRadius={6} stroke="none" isAnimationActive>
                      {sectors.map((s) => (
                        <Cell key={s.sector} fill={s.color} className="cursor-pointer" onClick={() => { setFilters({ sector: s.sector }); setView('stats'); }} />
                      ))}
                    </Pie>
                    <Tooltip content={<GlassTooltip />} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
                  <span className="tnum text-[34px] font-bold leading-none tracking-tight">{k.total}</span>
                  <span className="mt-1 text-[12px] text-ink-3">mô hình</span>
                </div>
              </div>
              <ul className="grid grid-cols-1 gap-x-5 gap-y-2 text-[14px] sm:grid-cols-2">
                {sectors.map((s) => (
                  <li key={s.sector} className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="size-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
                      <span className="truncate">{s.short}</span>
                    </span>
                    <span className="tnum text-ink-2">{s.count}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          {/* Vốn vay NHCSXH */}
          <Card className="flex flex-col p-6 sm:p-7 lg:col-span-5">
            <p className="text-[13px] font-medium text-ink-2">Tình hình vốn vay NHCSXH</p>
            <p className="tnum mt-2 text-[34px] font-bold leading-none tracking-tight">{formatMoneyShort(k.borrowedAmount + k.plannedAmount)}</p>
            <p className="mt-1 text-[13px] text-ink-2">đã vay {formatMoneyShort(k.borrowedAmount)} và nhu cầu dự kiến {formatMoneyShort(k.plannedAmount)}</p>
            <div className="mt-auto space-y-3.5 pt-6">
              {loans.map((l) => (
                <div key={l.status}>
                  <div className="mb-1.5 flex justify-between text-[14px]">
                    <span>{l.label}</span>
                    <span className="tnum text-ink-2">{l.count} hồ sơ · {formatPercent(k.total ? l.count / k.total : 0)}</span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-black/[0.06]">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ background: LOAN_COLORS[l.status] === '#CBD5E1' ? '#94A3B8' : LOAN_COLORS[l.status] }}
                      initial={{ width: 0 }}
                      whileInView={{ width: `${k.total ? (l.count / k.total) * 100 : 0}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 1, ease: EASE }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Sức khỏe hệ sinh thái */}
          <Card className="p-6 sm:p-7 lg:col-span-4">
            <p className="text-[13px] font-medium text-ink-2">Sức khỏe hệ sinh thái</p>
            <div className="mt-4 flex items-center gap-5">
              <HealthRing score={k.healthAvg} level={k.healthAvg >= 75 ? 'healthy' : k.healthAvg >= 50 ? 'watch' : 'critical'} size={110} stroke={11} label="điểm TB" />
              <ul className="space-y-2 text-[14px]">
                {(['healthy', 'watch', 'critical'] as const).map((l) => (
                  <li key={l} className="flex items-center gap-2">
                    <span className="size-2.5 rounded-full" style={{ background: HEALTH_META[l].color }} />
                    <span className="tnum w-6 font-semibold">{k[l]}</span>
                    <span className="text-ink-2">{HEALTH_META[l].short}</span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="mt-4 text-[13px] text-ink-2">Thang 0–100, tính từ trạng thái, tài chính, tăng trưởng, khó khăn và độ mới của dữ liệu.</p>
          </Card>

          {/* Nút thắt nóng nhất */}
          <Card className="p-6 sm:p-7 lg:col-span-4">
            <p className="flex items-center gap-1.5 text-[13px] font-medium text-ink-2">
              <Flame className="size-4 text-[#F97316]" /> Nút thắt nóng nhất
            </p>
            <ol className="mt-4 space-y-3">
              {diffs.map((d, i) => (
                <li key={d.tag} className="flex items-center gap-3">
                  <span className="tnum grid size-7 shrink-0 place-items-center rounded-full bg-amber-soft text-[13px] font-bold text-[#B45309]">{i + 1}</span>
                  <span className="min-w-0 flex-1 text-[15px] leading-snug">{d.tag}</span>
                  <span className="tnum text-[13px] text-ink-2">{d.count}</span>
                </li>
              ))}
            </ol>
            {topTheme && topTheme.recordIds.length > 0 && (
              <p className="mt-4 rounded-[14px] bg-canvas px-3 py-2.5 text-[13px] text-ink-2">
                Kiến nghị nhắc nhiều nhất: <b className="text-ink">{topTheme.label}</b> ({topTheme.recordIds.length} hồ sơ)
              </p>
            )}
          </Card>

          {/* Nhật ký hoạt động */}
          <Card className="p-6 sm:p-7 lg:col-span-4">
            <p className="text-[13px] font-medium text-ink-2">Nhật ký hoạt động mới</p>
            <ul className="mt-3 space-y-1">
              {feed.map((ev) => {
                const I = ev.kind === 'support' ? HeartHandshake : ev.kind === 'new' ? ClipboardPen : RefreshCw;
                return (
                  <li key={ev.id}>
                    <button type="button" onClick={() => openRecord(ev.recordId)} className="-mx-2 flex w-[calc(100%+16px)] items-start gap-3 rounded-[14px] px-2 py-2 text-left hover:bg-canvas">
                      <span className={cx('mt-0.5 grid size-7 shrink-0 place-items-center rounded-full', ev.kind === 'support' ? 'bg-green-soft text-green' : 'bg-brand-soft text-brand')}>
                        <I className="size-3.5" />
                      </span>
                      <span className="min-w-0">
                        <span className="line-clamp-1 text-[14px] font-medium">{ev.title}</span>
                        <span className="line-clamp-1 text-[12px] text-ink-3">{relativeDays(ev.date)} • {ev.subtitle}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Card>
        </motion.div>
      </div>
    </section>
  );
}
