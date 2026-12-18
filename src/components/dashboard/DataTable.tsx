import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Eye, MapPinned, Route, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useStartup } from '../../context/StartupContext';
import { INVESTMENT_BANDS, LOAN_LABELS, SECTOR_SHORT, VERIFICATION_LABELS, investmentBandOf } from '../../data/constants';
import type { EnrichedRecord } from '../../types/startup';
import { formatDate, formatMoneyShort } from '../../utils/format';
import { SectorTile } from '../ui/brand';
import { useIsMobile } from '../ui/hooks';
import { Badge, HealthBadge, PillButton, VerifiedMark, cx } from '../ui/primitives';

type SortKey = 'name' | 'ward' | 'sector' | 'health' | 'investment' | 'loan' | 'employees' | 'verification' | 'updated';
const LOAN_ORDER = { borrowed: 0, planned: 1, none: 2 };
const VER_ORDER = { verified: 0, pending: 1, needs_revision: 2 };

const sorters: Record<SortKey, (a: EnrichedRecord, b: EnrichedRecord) => number> = {
  name: (a, b) => a.data.modelName.localeCompare(b.data.modelName, 'vi'),
  ward: (a, b) => a.data.ward.localeCompare(b.data.ward, 'vi'),
  sector: (a, b) => a.data.sector.localeCompare(b.data.sector, 'vi'),
  health: (a, b) => a.health.score - b.health.score,
  investment: (a, b) => a.data.investmentAmount - b.data.investmentAmount,
  loan: (a, b) => LOAN_ORDER[a.data.nhcsxhLoan.status] - LOAN_ORDER[b.data.nhcsxhLoan.status],
  employees: (a, b) => (a.data.totalEmployees ?? 0) - (b.data.totalEmployees ?? 0),
  verification: (a, b) => VER_ORDER[a.record.verificationStatus] - VER_ORDER[b.record.verificationStatus],
  updated: (a, b) => a.latest.recordedAt.localeCompare(b.latest.recordedAt),
};

export function DataTable() {
  const { filtered, filters, setFilters, role, canSee, openRecord, showOnMap, addToRoute } = useStartup();
  const isMobile = useIsMobile();
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'updated', dir: -1 });
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(0);
  const [selected, setSelected] = useState<string[]>([]);
  const manager = role === 'manager';

  const rows = useMemo(() => [...filtered].sort((a, b) => sorters[sort.key](a, b) * sort.dir), [filtered, sort]);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  useEffect(() => setPage(0), [filtered, pageSize]);
  useEffect(() => setSelected((s) => s.filter((id) => filtered.some((e) => e.record.id === id))), [filtered]);
  const view = rows.slice(page * pageSize, page * pageSize + pageSize);
  const allOnPage = view.length > 0 && view.every((e) => selected.includes(e.record.id));

  // hàm render (không phải component) để nút sắp xếp không bị dựng lại và mất focus
  const th = (k: SortKey, children: React.ReactNode, right?: boolean) => (
    <th key={k} scope="col" className={cx('whitespace-nowrap px-2.5 py-2.5 font-medium', right && 'text-right')} aria-sort={sort.key === k ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
      <button type="button" onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? (s.dir === 1 ? -1 : 1) : 1 }))} className="inline-flex items-center gap-1 hover:text-ink">
        {children}
        {sort.key === k && (sort.dir === 1 ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
      </button>
    </th>
  );

  const band = (e: EnrichedRecord) => INVESTMENT_BANDS.find((b) => b.key === investmentBandOf(e.data.investmentAmount))!.label;

  return (
    <section className="rounded-[24px] bg-white shadow-tile" aria-label="Bảng số liệu chi tiết">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hair p-4 sm:px-6">
        <div>
          <h3 className="text-[16px] font-semibold tracking-tight">Bảng số liệu chi tiết</h3>
          <p className="tnum text-[12.5px] text-ink-3">{rows.length} hồ sơ khớp bộ lọc</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex h-9 items-center gap-2 rounded-full bg-black/[0.05] px-3">
            <Search className="size-4 text-ink-3" />
            <input value={filters.searchQuery} onChange={(e) => setFilters({ searchQuery: e.target.value })} placeholder="Tìm nhanh" aria-label="Tìm trong bảng" className="w-36 bg-transparent text-[14px] outline-none placeholder:text-ink-3 sm:w-44" />
            {filters.searchQuery && (
              <button type="button" aria-label="Xóa tìm" onClick={() => setFilters({ searchQuery: '' })}><X className="size-3.5 text-ink-3" /></button>
            )}
          </label>
          {manager && selected.length > 0 && (
            <PillButton size="sm" icon={<Route className="size-4" />} onClick={() => { addToRoute(selected); setSelected([]); }}>
              Thêm {selected.length} vào lộ trình
            </PillButton>
          )}
        </div>
      </div>

      {isMobile ? (
        <ul className="divide-y divide-hair">
          {view.map((e) => (
            <li key={e.record.id} className="flex gap-3 px-4 py-3.5">
              {manager && (
                <input type="checkbox" aria-label={`Chọn ${e.data.modelName}`} className="mt-1 size-4 accent-[#0071E3]" checked={selected.includes(e.record.id)} onChange={(ev) => setSelected((s) => (ev.target.checked ? [...s, e.record.id] : s.filter((x) => x !== e.record.id)))} />
              )}
              <button type="button" onClick={() => openRecord(e.record.id)} className="min-w-0 flex-1 text-left">
                <span className="flex items-center gap-1 text-[15px] font-semibold">
                  <span className="truncate">{e.data.modelName}</span>
                  {e.record.verificationStatus === 'verified' && <VerifiedMark className="shrink-0" />}
                </span>
                <span className="block text-[13px] text-ink-2">{e.data.fullName} • {e.data.ward}</span>
                <span className="mt-1.5 flex flex-wrap gap-1.5">
                  {canSee(e) && <HealthBadge score={e.health.score} level={e.health.level} />}
                  <Badge tone="neutral" className="tnum">{canSee(e) ? formatMoneyShort(e.data.investmentAmount) : band(e)}</Badge>
                  <Badge tone="neutral">{SECTOR_SHORT[e.data.sector]}</Badge>
                </span>
              </button>
              <button type="button" aria-label="Xem trên bản đồ" onClick={() => showOnMap(e.record.id)} className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                <MapPinned className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-[13.5px]">
            <thead className="bg-canvas/70 text-[12.5px] text-ink-2">
              <tr>
                {manager && (
                  <th className="w-10 px-3 py-2.5">
                    <input type="checkbox" aria-label="Chọn cả trang" className="size-4 accent-[#0071E3]" checked={allOnPage} onChange={(ev) => setSelected((s) => (ev.target.checked ? [...new Set([...s, ...view.map((e) => e.record.id)])] : s.filter((id) => !view.some((e) => e.record.id === id))))} />
                  </th>
                )}
                {th('name', 'Mô hình & Chủ cơ sở')}
                {th('ward', 'Xã/Phường')}
                {th('sector', 'Lĩnh vực')}
                {manager && th('health', 'Sức khỏe')}
                {th('investment', 'Quy mô vốn', true)}
                {manager && th('loan', 'Vay NHCSXH')}
                {th('employees', 'Lao động', true)}
                {th('verification', 'Xác minh')}
                {th('updated', 'Cập nhật cuối')}
                <th scope="col" className="px-3 py-2.5 text-right font-medium">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hair">
              {view.map((e) => (
                <tr key={e.record.id} className={cx('transition-colors hover:bg-canvas/60', selected.includes(e.record.id) && 'bg-brand-soft/50')}>
                  {manager && (
                    <td className="px-2.5 py-3">
                      <input type="checkbox" aria-label={`Chọn ${e.data.modelName}`} className="size-4 accent-[#0071E3]" checked={selected.includes(e.record.id)} onChange={(ev) => setSelected((s) => (ev.target.checked ? [...s, e.record.id] : s.filter((x) => x !== e.record.id)))} />
                    </td>
                  )}
                  <td className="px-2.5 py-3">
                    <button type="button" onClick={() => openRecord(e.record.id)} className="flex items-center gap-3 text-left">
                      <SectorTile sector={e.data.sector} size={34} />
                      <span className="min-w-0">
                        <span className="block max-w-[210px] truncate font-medium">{e.data.modelName}</span>
                        <span className="block text-[12.5px] text-ink-2">{e.data.fullName}</span>
                      </span>
                    </button>
                  </td>
                  <td className="px-2.5 py-3 text-ink-2">{e.data.ward}</td>
                  <td className="px-2.5 py-3 text-ink-2">{SECTOR_SHORT[e.data.sector]}</td>
                  {manager && <td className="px-2.5 py-3"><HealthBadge score={e.health.score} level={e.health.level} /></td>}
                  <td className="tnum whitespace-nowrap px-2.5 py-3 text-right">{canSee(e) ? formatMoneyShort(e.data.investmentAmount) : band(e)}</td>
                  {manager && (
                    <td className="tnum whitespace-nowrap px-2.5 py-3">
                      {LOAN_LABELS[e.data.nhcsxhLoan.status]}
                      {e.data.nhcsxhLoan.amount ? <span className="block text-[12px] text-ink-3">{formatMoneyShort(e.data.nhcsxhLoan.amount)}</span> : null}
                    </td>
                  )}
                  <td className="tnum px-2.5 py-3 text-right">{e.data.totalEmployees ?? 0}</td>
                  <td className="px-2.5 py-3">
                    <Badge tone={e.record.verificationStatus === 'verified' ? 'blue' : e.record.verificationStatus === 'pending' ? 'amber' : 'coral'}>{VERIFICATION_LABELS[e.record.verificationStatus]}</Badge>
                  </td>
                  <td className="tnum whitespace-nowrap px-2.5 py-3 text-ink-2">
                    {formatDate(e.latest.recordedAt)}
                    {e.health.isStale90Days && manager && <span className="block text-[12px] text-coral">Quá 90 ngày</span>}
                  </td>
                  <td className="px-2.5 py-3">
                    <div className="flex justify-end gap-1">
                      <button type="button" aria-label={`Mở hồ sơ ${e.data.modelName}`} title="Mở hồ sơ" onClick={() => openRecord(e.record.id)} className="grid size-8 place-items-center rounded-full hover:bg-black/5"><Eye className="size-4" /></button>
                      <button type="button" aria-label={`Xem ${e.data.modelName} trên bản đồ`} title="Xem trên bản đồ" onClick={() => showOnMap(e.record.id)} className="grid size-8 place-items-center rounded-full hover:bg-black/5"><MapPinned className="size-4" /></button>
                      {manager && <button type="button" aria-label="Thêm vào lộ trình" title="Thêm vào lộ trình" onClick={() => addToRoute([e.record.id])} className="grid size-8 place-items-center rounded-full hover:bg-black/5"><Route className="size-4" /></button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.length === 0 && <p className="px-6 py-10 text-center text-[14px] text-ink-2">Không có hồ sơ nào khớp. Hãy xóa bớt điều kiện lọc.</p>}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-hair px-4 py-3 text-[13px] text-ink-2 sm:px-6">
        <label className="flex items-center gap-2">
          Mỗi trang
          <select value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))} className="rounded-full border border-hair-strong bg-white px-2.5 py-1">
            {[10, 20, 50].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <div className="flex items-center gap-2">
          <span className="tnum">
            {rows.length ? page * pageSize + 1 : 0}–{Math.min(rows.length, (page + 1) * pageSize)} / {rows.length}
          </span>
          <button type="button" aria-label="Trang trước" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="grid size-8 place-items-center rounded-full hover:bg-black/5 disabled:opacity-30"><ChevronLeft className="size-4" /></button>
          <button type="button" aria-label="Trang sau" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)} className="grid size-8 place-items-center rounded-full hover:bg-black/5 disabled:opacity-30"><ChevronRight className="size-4" /></button>
        </div>
      </div>
    </section>
  );
}
