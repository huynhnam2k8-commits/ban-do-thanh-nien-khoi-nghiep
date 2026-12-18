import { useState, type ReactNode } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useStartup } from '../../context/StartupContext';
import { LOAN_COLORS } from '../../data/constants';
import type { ActivityStatus, LoanStatus } from '../../types/startup';
import { growthTimeline, investmentBandDist, loanSummary, sectorDistribution, statusDist, topDifficulties, topSupportNeeds, wardDistribution } from '../../utils/analytics';
import { GlassTooltip } from '../landing/BentoShowcase';
import { Card, SegmentedControl, cx } from '../ui/primitives';

const AXIS = { fontSize: 12, fill: '#86868B' };
const GRID = { stroke: 'rgba(0,0,0,0.07)', strokeDasharray: '3 5' };
const legendText = (v: string) => <span style={{ color: '#1D1D1F' }}>{v}</span>;

export function ChartCard({ title, sub, action, children, className }: { title: string; sub?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <Card className={cx('flex flex-col p-5 sm:p-6', className)}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-[16px] font-semibold tracking-tight">{title}</h3>
          {sub && <p className="mt-0.5 text-[12.5px] text-ink-3">{sub}</p>}
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}

const Empty = () => <p className="grid h-40 place-items-center text-[14px] text-ink-3">Không có dữ liệu khớp bộ lọc.</p>;

export function ChartsGrid() {
  const { filtered, filters, setFilters, role } = useStartup();
  const [distTab, setDistTab] = useState<'band' | 'status'>('band');
  const [needTab, setNeedTab] = useState<'diff' | 'need'>('diff');
  const wards = wardDistribution(filtered).slice(0, 10);
  const sectors = sectorDistribution(filtered);
  const loans = loanSummary(filtered);
  const bands = investmentBandDist(filtered);
  const statuses = statusDist(filtered);
  const diffs = topDifficulties(filtered, 6);
  const needs = topSupportNeeds(filtered, 6);
  const growth = growthTimeline(filtered);
  const n = filtered.length || 1;

  return (
    <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
      <ChartCard title="Phân bố mô hình theo Xã/Phường" sub="Bấm vào cột để lọc chéo toàn trang">
        {wards.length ? (
          <div style={{ height: 40 + wards.length * 34 }}>
            <ResponsiveContainer>
              <BarChart data={wards} layout="vertical" margin={{ left: 0, right: 16, top: 0, bottom: 0 }}>
                <CartesianGrid {...GRID} horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="ward" width={150} tick={{ ...AXIS, fill: '#1D1D1F', fontSize: 11.5 }} tickFormatter={(w: string) => w.replace(/^Phường /, 'P. ').replace(/^Xã /, 'X. ')} axisLine={false} tickLine={false} />
                <Tooltip content={<GlassTooltip />} cursor={{ fill: 'rgba(0,113,227,0.06)' }} />
                <Bar dataKey="count" name="Số mô hình" radius={[0, 8, 8, 0]} barSize={18} className="cursor-pointer" onClick={(d: { ward?: string }) => d.ward && setFilters({ ward: filters.ward === d.ward ? 'all' : d.ward })}>
                  {wards.map((w) => (
                    <Cell key={w.ward} fill={filters.ward === w.ward ? '#005BB5' : '#0071E3'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : <Empty />}
      </ChartCard>

      <ChartCard title="Cơ cấu lĩnh vực khởi nghiệp" sub="Bấm vào lát để lọc theo lĩnh vực">
        {sectors.length ? (
          <div className="grid items-center gap-4 sm:grid-cols-[240px_1fr]">
            <div className="relative mx-auto h-[240px] w-[240px]">
              <ResponsiveContainer>
                <PieChart>
                  <Pie data={sectors} dataKey="count" nameKey="short" innerRadius={74} outerRadius={112} paddingAngle={2} cornerRadius={6} stroke="none">
                    {sectors.map((s) => (
                      <Cell key={s.sector} fill={s.color} opacity={filters.sector === 'all' || filters.sector === s.sector ? 1 : 0.35} className="cursor-pointer" onClick={() => setFilters({ sector: filters.sector === s.sector ? 'all' : s.sector })} />
                    ))}
                  </Pie>
                  <Tooltip content={<GlassTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
                <span className="tnum text-[34px] font-bold leading-none">{filtered.length}</span>
                <span className="mt-1 text-[12px] text-ink-3">mô hình</span>
              </div>
            </div>
            <ul className="space-y-1.5 text-[14px]">
              {sectors.map((s) => (
                <li key={s.sector}>
                  <button type="button" onClick={() => setFilters({ sector: filters.sector === s.sector ? 'all' : s.sector })} className={cx('flex w-full items-center justify-between gap-2 rounded-[10px] px-2 py-1 text-left hover:bg-canvas', filters.sector === s.sector && 'bg-brand-soft')}>
                    <span className="flex items-center gap-2">
                      <span className="size-2.5 rounded-full" style={{ background: s.color }} />
                      {s.short}
                    </span>
                    <span className="tnum text-ink-2">{s.count}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : <Empty />}
      </ChartCard>

      <ChartCard title="Tình hình vay vốn NHCSXH" sub="Số hồ sơ và tổng vốn (triệu đồng) theo nhóm">
        <div className="h-[260px]">
          <ResponsiveContainer>
            <BarChart data={loans} margin={{ left: -10, right: 0, top: 6 }} barGap={6}>
              <CartesianGrid {...GRID} vertical={false} />
              <XAxis dataKey="label" tick={{ ...AXIS, fill: '#1D1D1F' }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="l" allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} />
              <YAxis yAxisId="r" orientation="right" tick={AXIS} axisLine={false} tickLine={false} unit=" tr" width={64} />
              <Tooltip content={<GlassTooltip />} cursor={{ fill: 'rgba(0,0,0,0.03)' }} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12.5 }} formatter={legendText} />
              <Bar
                yAxisId="l"
                dataKey="count"
                name="Số hồ sơ"
                radius={[8, 8, 0, 0]}
                barSize={26}
                className={role === 'manager' ? 'cursor-pointer' : undefined}
                onClick={(d: { status?: LoanStatus }) => role === 'manager' && d.status && setFilters({ loanStatus: filters.loanStatus === d.status ? 'all' : d.status })}
              >
                {loans.map((l) => (
                  <Cell key={l.status} fill={LOAN_COLORS[l.status] === '#CBD5E1' ? '#94A3B8' : LOAN_COLORS[l.status]} />
                ))}
              </Bar>
              <Bar yAxisId="r" dataKey="amountTr" name="Tổng vốn (tr)" fill="#7DD3FC" radius={[8, 8, 0, 0]} barSize={26} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <ChartCard
        title={distTab === 'band' ? 'Quy mô đầu tư' : 'Trạng thái hoạt động'}
        sub="Bấm vào cột để lọc"
        action={
          <SegmentedControl<'band' | 'status'> ariaLabel="Chọn biểu đồ" size="sm" value={distTab} onChange={setDistTab} options={[{ value: 'band', label: 'Quy mô vốn' }, { value: 'status', label: 'Trạng thái' }]} />
        }
      >
        <div className="h-[260px]">
          <ResponsiveContainer>
            {distTab === 'band' ? (
              <BarChart data={bands} margin={{ left: -18, right: 6, top: 6 }}>
                <CartesianGrid {...GRID} vertical={false} />
                <XAxis dataKey="label" tick={{ ...AXIS, fill: '#1D1D1F' }} axisLine={false} tickLine={false} interval={0} />
                <YAxis allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} />
                <Tooltip content={<GlassTooltip />} cursor={{ fill: 'rgba(0,0,0,0.03)' }} />
                <Bar dataKey="count" name="Số mô hình" radius={[8, 8, 0, 0]} barSize={34} className="cursor-pointer" onClick={(d: { key?: typeof filters.investmentBand }) => d.key && setFilters({ investmentBand: filters.investmentBand === d.key ? 'all' : d.key })}>
                  {bands.map((b) => (
                    <Cell key={b.key} fill={filters.investmentBand === b.key ? '#005BB5' : '#0EA5E9'} />
                  ))}
                </Bar>
              </BarChart>
            ) : (
              <BarChart data={statuses} margin={{ left: -18, right: 6, top: 6 }}>
                <CartesianGrid {...GRID} vertical={false} />
                <XAxis dataKey="label" tick={{ ...AXIS, fill: '#1D1D1F', fontSize: 11 }} axisLine={false} tickLine={false} interval={0} />
                <YAxis allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} />
                <Tooltip content={<GlassTooltip />} cursor={{ fill: 'rgba(0,0,0,0.03)' }} />
                <Bar dataKey="count" name="Số mô hình" radius={[8, 8, 0, 0]} barSize={34} className="cursor-pointer" onClick={(d: { status?: ActivityStatus }) => d.status && setFilters({ status: filters.status === d.status ? 'all' : d.status })}>
                  {statuses.map((s) => (
                    <Cell key={s.status} fill={s.color} opacity={filters.status === 'all' || filters.status === s.status ? 1 : 0.35} />
                  ))}
                </Bar>
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </ChartCard>

      <ChartCard
        title={needTab === 'diff' ? 'Khó khăn phổ biến' : 'Nhu cầu hỗ trợ'}
        sub={`Tỷ lệ trên ${filtered.length} hồ sơ đang xem`}
        action={<SegmentedControl<'diff' | 'need'> ariaLabel="Chọn danh sách" size="sm" value={needTab} onChange={setNeedTab} options={[{ value: 'diff', label: 'Khó khăn' }, { value: 'need', label: 'Nhu cầu' }]} />}
      >
        {(needTab === 'diff' ? diffs : needs).length === 0 ? (
          <Empty />
        ) : (
          <ul className="space-y-3.5">
            {(needTab === 'diff' ? diffs : needs).map((t) => {
              const active = needTab === 'diff' ? filters.difficultyTag === t.tag : filters.supportNeedTag === t.tag;
              return (
                <li key={t.tag}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-[14px]">
                    <span>{t.tag}</span>
                    <span className="flex shrink-0 items-center gap-3">
                      <span className="tnum text-ink-2">{t.count}</span>
                      {role !== 'public' && (
                        <button
                          type="button"
                          onClick={() => setFilters(needTab === 'diff' ? { difficultyTag: active ? 'all' : t.tag } : { supportNeedTag: active ? 'all' : t.tag })}
                          className={cx('rounded-full px-2.5 py-0.5 text-[12px] font-medium', active ? 'bg-brand text-white' : 'bg-brand-soft text-brand-deep hover:bg-[#d6e9ff]')}
                        >
                          {active ? 'Đang lọc' : 'Lọc ngay'}
                        </button>
                      )}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-black/[0.06]">
                    <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${(t.count / n) * 100}%`, background: needTab === 'diff' ? '#F59E0B' : '#0071E3' }} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </ChartCard>

      <ChartCard title="Xu hướng tăng trưởng theo thời gian" sub="Dựng lại từ lịch sử cập nhật: số mô hình và tổng vốn tích lũy (tỷ đồng)">
        <div className="h-[260px]">
          <ResponsiveContainer>
            <AreaChart data={growth} margin={{ left: -18, right: 0, top: 6 }}>
              <defs>
                <linearGradient id="gModels" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#0071E3" stopOpacity={0.28} />
                  <stop offset="1" stopColor="#0071E3" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gInv" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#10B981" stopOpacity={0.25} />
                  <stop offset="1" stopColor="#10B981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid {...GRID} vertical={false} />
              <XAxis dataKey="month" tick={AXIS} axisLine={false} tickLine={false} />
              <YAxis yAxisId="l" allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} />
              <YAxis yAxisId="r" orientation="right" tick={AXIS} axisLine={false} tickLine={false} width={44} />
              <Tooltip content={<GlassTooltip />} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12.5 }} formatter={legendText} />
              <Area yAxisId="l" type="monotone" dataKey="models" name="Số mô hình" stroke="#0071E3" strokeWidth={2.2} fill="url(#gModels)" />
              <Area yAxisId="r" type="monotone" dataKey="investmentTy" name="Tổng vốn (tỷ)" stroke="#10B981" strokeWidth={2.2} fill="url(#gInv)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </ChartCard>
    </div>
  );
}
