import { AnimatePresence, motion } from 'framer-motion';
import { Banknote, Briefcase, CalendarClock, FileSpreadsheet, Funnel, HeartPulse, Presentation, Printer, Sparkles, Store, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useStartup } from '../../context/StartupContext';
import {
  ACTIVITY_LABELS,
  ACTIVITY_STATUSES,
  DEFAULT_FILTERS,
  DIFFICULTY_TAGS,
  HEALTH_LEVELS,
  HEALTH_META,
  INVESTMENT_BANDS,
  LOAN_LABELS,
  LOAN_STATUSES,
  SECTORS,
  SECTOR_SHORT,
  SUPPORT_NEED_TAGS,
  VERIFICATION_LABELS,
} from '../../data/constants';
import type { FilterState } from '../../types/startup';
import { computeKpis, smartInsights } from '../../utils/analytics';
import { toCSV, downloadBlob } from '../../utils/csvExport';
import { ageGroup, calcAge, formatDate, formatMoneyShort, formatPercent, todayStamp } from '../../utils/format';
import { CountUp, PillButton, SPRING, cx } from '../ui/primitives';
import { WardCombobox } from '../ui/WardCombobox';
import { ChartsGrid } from './ChartsGrid';
import { DataTable } from './DataTable';
import { PrintReport } from './PrintReport';

/** Nhãn chip cho từng điều kiện lọc đang bật. */
export function filterChips(f: FilterState): { key: keyof FilterState; label: string }[] {
  const out: { key: keyof FilterState; label: string }[] = [];
  if (f.searchQuery) out.push({ key: 'searchQuery', label: `Tìm: “${f.searchQuery}”` });
  if (f.ward !== 'all') out.push({ key: 'ward', label: f.ward });
  if (f.sector !== 'all') out.push({ key: 'sector', label: SECTOR_SHORT[f.sector] });
  if (f.status !== 'all') out.push({ key: 'status', label: ACTIVITY_LABELS[f.status] });
  if (f.loanStatus !== 'all') out.push({ key: 'loanStatus', label: `Vay: ${LOAN_LABELS[f.loanStatus]}` });
  if (f.investmentBand !== 'all') out.push({ key: 'investmentBand', label: `Vốn ${INVESTMENT_BANDS.find((b) => b.key === f.investmentBand)!.label.toLowerCase()}` });
  if (f.difficultyTag !== 'all') out.push({ key: 'difficultyTag', label: f.difficultyTag });
  if (f.supportNeedTag !== 'all') out.push({ key: 'supportNeedTag', label: f.supportNeedTag });
  if (f.healthLevel !== 'all') out.push({ key: 'healthLevel', label: HEALTH_META[f.healthLevel].label });
  if (f.verificationStatus !== 'all') out.push({ key: 'verificationStatus', label: VERIFICATION_LABELS[f.verificationStatus] });
  if (f.onlyPriority) out.push({ key: 'onlyPriority', label: 'Đánh dấu ưu tiên' });
  if (f.onlyStale90Days) out.push({ key: 'onlyStale90Days', label: 'Quá 90 ngày chưa cập nhật' });
  if (f.nearMeRadiusKm) out.push({ key: 'nearMeRadiusKm', label: `Trong ${f.nearMeRadiusKm} km quanh tôi` });
  return out;
}

export function FilterChipsBar() {
  const { filters, setFilters, resetFilters } = useStartup();
  const chips = filterChips(filters);
  if (!chips.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Điều kiện lọc đang bật">
      <AnimatePresence initial={false}>
        {chips.map((c) => (
          <motion.button
            layout
            key={c.key}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={SPRING}
            type="button"
            onClick={() => setFilters({ [c.key]: DEFAULT_FILTERS[c.key] } as Partial<FilterState>)}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-brand px-3.5 text-[13px] font-medium text-white shadow-tile"
            aria-label={`Bỏ lọc ${c.label}`}
          >
            {c.label}
            <X className="size-3.5" />
          </motion.button>
        ))}
      </AnimatePresence>
      <button type="button" onClick={() => { resetFilters(); setFilters({ searchQuery: '', nearMeRadiusKm: null }); }} className="text-[13px] font-medium text-brand">
        Xóa tất cả
      </button>
    </div>
  );
}

function KpiCard({ icon, color, label, value, sub }: { icon: ReactNode; color: string; label: string; value: ReactNode; sub: ReactNode }) {
  return (
    <div className="rounded-[24px] bg-white p-5 shadow-tile">
      <div className="flex items-center gap-2 text-[13px] font-medium" style={{ color }}>
        <span className="grid size-7 place-items-center rounded-full" style={{ background: `${color}1a` }}>{icon}</span>
        {label}
      </div>
      <p className="tnum mt-3 text-[30px] font-bold leading-none tracking-tight">{value}</p>
      <p className="tnum mt-2 text-[12.5px] leading-snug text-ink-2">{sub}</p>
    </div>
  );
}

function AdvancedFilters() {
  const { filters, setFilters, visible, role } = useStartup();
  const wards = [...new Set(visible.map((e) => e.data.ward))];
  const manager = role === 'manager';
  const sel = 'field !py-2 !pl-3 !pr-8 !text-[14px]';
  return (
    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
      <WardCombobox compact allowAll value={filters.ward} onChange={(v) => setFilters({ ward: v })} onlyNames={wards} />
      <select className={sel} aria-label="Lĩnh vực" value={filters.sector} onChange={(e) => setFilters({ sector: e.target.value as FilterState['sector'] })}>
        <option value="all">Mọi lĩnh vực</option>
        {SECTORS.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <select className={sel} aria-label="Trạng thái" value={filters.status} onChange={(e) => setFilters({ status: e.target.value as FilterState['status'] })}>
        <option value="all">Mọi trạng thái</option>
        {ACTIVITY_STATUSES.map((s) => <option key={s} value={s}>{ACTIVITY_LABELS[s]}</option>)}
      </select>
      <select className={sel} aria-label="Quy mô vốn" value={filters.investmentBand} onChange={(e) => setFilters({ investmentBand: e.target.value as FilterState['investmentBand'] })}>
        <option value="all">Mọi quy mô vốn</option>
        {INVESTMENT_BANDS.map((b) => <option key={b.key} value={b.key}>{b.label}</option>)}
      </select>
      {manager && (
        <>
          <select className={sel} aria-label="Vay NHCSXH" value={filters.loanStatus} onChange={(e) => setFilters({ loanStatus: e.target.value as FilterState['loanStatus'] })}>
            <option value="all">Vay NHCSXH: tất cả</option>
            {LOAN_STATUSES.map((s) => <option key={s} value={s}>{LOAN_LABELS[s]}</option>)}
          </select>
          <select className={sel} aria-label="Khó khăn" value={filters.difficultyTag} onChange={(e) => setFilters({ difficultyTag: e.target.value })}>
            <option value="all">Mọi khó khăn</option>
            {DIFFICULTY_TAGS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select className={sel} aria-label="Nhu cầu hỗ trợ" value={filters.supportNeedTag} onChange={(e) => setFilters({ supportNeedTag: e.target.value })}>
            <option value="all">Mọi nhu cầu hỗ trợ</option>
            {SUPPORT_NEED_TAGS.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select className={sel} aria-label="Sức khỏe" value={filters.healthLevel} onChange={(e) => setFilters({ healthLevel: e.target.value as FilterState['healthLevel'] })}>
            <option value="all">Mọi mức sức khỏe</option>
            {HEALTH_LEVELS.map((l) => <option key={l} value={l}>{HEALTH_META[l].label}</option>)}
          </select>
          <select className={sel} aria-label="Xác minh" value={filters.verificationStatus} onChange={(e) => setFilters({ verificationStatus: e.target.value as FilterState['verificationStatus'] })}>
            <option value="all">Mọi trạng thái xác minh</option>
            {(['verified', 'pending', 'needs_revision'] as const).map((v) => <option key={v} value={v}>{VERIFICATION_LABELS[v]}</option>)}
          </select>
          <label className="flex items-center gap-2.5 rounded-[14px] border border-hair-strong px-3 py-2 text-[14px]">
            <input type="checkbox" className="size-4 accent-[#0071E3]" checked={filters.onlyPriority} onChange={(e) => setFilters({ onlyPriority: e.target.checked })} />
            Chỉ hồ sơ ưu tiên
          </label>
          <label className="flex items-center gap-2.5 rounded-[14px] border border-hair-strong px-3 py-2 text-[14px]">
            <input type="checkbox" className="size-4 accent-[#0071E3]" checked={filters.onlyStale90Days} onChange={(e) => setFilters({ onlyStale90Days: e.target.checked })} />
            Quá 90 ngày chưa cập nhật
          </label>
        </>
      )}
    </div>
  );
}

export function exportCsv(rows: ReturnType<typeof useStartup>['filtered'], manager: boolean) {
  const header = manager
    ? ['Mã', 'Mô hình', 'Chủ cơ sở', 'SĐT', 'Ngày sinh', 'Nhóm tuổi', 'Xã/Phường', 'Địa chỉ', 'Vĩ độ', 'Kinh độ', 'Lĩnh vực', 'Sản phẩm', 'Trạng thái', 'Vốn đầu tư (đ)', 'Vay NHCSXH', 'Số tiền vay (đ)', 'Tổng lao động', 'Lao động thanh niên', 'Điểm sức khỏe', 'Mức', 'Xác minh', 'Cập nhật cuối', 'Khó khăn', 'Kiến nghị']
    : ['Mã', 'Mô hình', 'Chủ cơ sở', 'Xã/Phường', 'Lĩnh vực', 'Sản phẩm', 'Trạng thái', 'Quy mô vốn', 'Tổng lao động', 'Cập nhật cuối'];
  const data = rows.map((e) => {
    const d = e.data;
    return manager
      ? [e.record.id, d.modelName, d.fullName, d.phone, formatDate(d.dob), ageGroup(calcAge(d.dob)), d.ward, d.address, d.coordinates.lat, d.coordinates.lng, d.sector, d.products, ACTIVITY_LABELS[d.activityStatus], d.investmentAmount, LOAN_LABELS[d.nhcsxhLoan.status], d.nhcsxhLoan.amount ?? '', d.totalEmployees ?? '', d.youthEmployees ?? '', e.health.score, HEALTH_META[e.health.level].label, VERIFICATION_LABELS[e.record.verificationStatus], formatDate(e.latest.recordedAt), d.difficultyTags.join('; '), d.recommendations]
      : [e.record.id, d.modelName, d.fullName, d.ward, d.sector, d.products, ACTIVITY_LABELS[d.activityStatus], INVESTMENT_BANDS.find((b) => d.investmentAmount >= b.min && d.investmentAmount < b.max)?.label, d.totalEmployees ?? '', formatDate(e.latest.recordedAt)];
  });
  downloadBlob(toCSV(header, data), `bao-cao-khoi-nghiep-can-tho-${todayStamp()}.csv`, 'text/csv;charset=utf-8');
}

export function DashboardView() {
  const { filtered, visible, role, setKeynote, toast, filters } = useStartup();
  const [showFilters, setShowFilters] = useState(false);
  const k = computeKpis(filtered, visible.length);
  const insights = smartInsights(filtered);
  const nChips = filterChips(filters).length;

  return (
    <div className="min-h-[calc(100dvh-52px)] bg-canvas">
      <div className="no-print mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[32px] font-bold tracking-tight sm:text-[40px]">Thống kê</h1>
            <p className="tnum text-[15px] text-ink-2">
              Đang xem {filtered.length} / {visible.length} hồ sơ{role === 'public' ? ' đã xác minh' : ''}. Biểu đồ, bảng và bản đồ dùng chung bộ lọc.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <PillButton variant="secondary" size="sm" icon={<FileSpreadsheet className="size-4" />} onClick={() => { exportCsv(filtered, role === 'manager'); toast(`Đã xuất CSV ${filtered.length} hồ sơ`); }}>
              Xuất CSV
            </PillButton>
            <PillButton variant="secondary" size="sm" icon={<Printer className="size-4" />} onClick={() => window.print()}>
              In báo cáo A4
            </PillButton>
            <PillButton variant="dark" size="sm" icon={<Presentation className="size-4" />} onClick={() => setKeynote(true)}>
              Trình chiếu
            </PillButton>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            aria-expanded={showFilters}
            onClick={() => setShowFilters((s) => !s)}
            className={cx('inline-flex h-9 items-center gap-2 rounded-full px-4 text-[14px] font-medium transition-colors', showFilters ? 'bg-ink text-white' : 'bg-white shadow-tile hover:bg-white/80')}
          >
            <Funnel className="size-4" /> Bộ lọc{nChips ? ` (${nChips})` : ''}
          </button>
          <FilterChipsBar />
        </div>
        <AnimatePresence initial={false}>
          {showFilters && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={SPRING} className="overflow-hidden">
              <div className="mt-3 rounded-[24px] bg-white p-4 shadow-tile">
                <AdvancedFilters />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-6">
          <KpiCard icon={<Store className="size-4" />} color="#0071E3" label="Tổng số mô hình" value={<CountUp value={k.total} />} sub={`trên ${k.totalAll} toàn TP, ${k.verified} đã xác minh`} />
          <KpiCard icon={<Banknote className="size-4" />} color="#0EA5E9" label="Tổng quy mô vốn" value={<CountUp value={k.investmentTotal} format={formatMoneyShort} />} sub={`TB ${formatMoneyShort(k.investmentAvg)} mỗi mô hình`} />
          <KpiCard icon={<Briefcase className="size-4" />} color="#F59E0B" label="Vay vốn NHCSXH" value={<span>{k.borrowedCount}<span className="text-ink-3"> / </span>{k.plannedCount}</span>} sub={`đã vay / dự kiến, tổng ${formatMoneyShort(k.borrowedAmount + k.plannedAmount)}`} />
          <KpiCard icon={<Sparkles className="size-4" />} color="#16A34A" label="Việc làm tạo ra" value={<CountUp value={k.employees} />} sub={`${formatPercent(k.employees ? k.youthEmployees / k.employees : 0)} là lao động thanh niên`} />
          <KpiCard icon={<HeartPulse className="size-4" />} color="#EF4444" label="Sức khỏe trung bình" value={<span><CountUp value={k.healthAvg} /><span className="text-[18px] text-ink-3">/100</span></span>} sub={`${k.critical} mô hình cảnh báo đỏ`} />
          <KpiCard icon={<CalendarClock className="size-4" />} color="#6366F1" label="Cập nhật 30 ngày qua" value={<CountUp value={k.updates30} />} sub={`${k.stale90} hồ sơ quá 90 ngày chưa cập nhật`} />
        </div>

        <div className="mt-4 rounded-[24px] bg-gradient-to-br from-tint-blue to-tint-green p-5 sm:p-6">
          <p className="flex items-center gap-2 text-[14px] font-semibold text-brand-deep">
            <Sparkles className="size-4" /> Nhận định nhanh tự động
          </p>
          <ul className="mt-3 grid gap-2.5 md:grid-cols-2">
            {insights.map((s) => (
              <li key={s} className="flex gap-2.5 text-[15px] leading-relaxed">
                <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-brand" />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-5">
          <ChartsGrid />
        </div>
        <div className="mt-5">
          <DataTable />
        </div>
      </div>
      <PrintReport kpis={k} insights={insights} />
    </div>
  );
}
