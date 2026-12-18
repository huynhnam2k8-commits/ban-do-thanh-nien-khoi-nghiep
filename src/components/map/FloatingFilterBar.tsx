import { PanelLeftClose, Search, X } from 'lucide-react';
import { useMemo } from 'react';
import { useStartup } from '../../context/StartupContext';
import { ACTIVITY_COLORS, ACTIVITY_LABELS, ACTIVITY_STATUSES, DEFAULT_FILTERS, HEALTH_LEVELS, HEALTH_META, LOAN_LABELS, LOAN_STATUSES, SECTORS, SECTOR_COLORS, SECTOR_SHORT } from '../../data/constants';

const SHORT_STATUS = { idea: 'Ý tưởng', thriving: 'Hoạt động tốt', maintaining: 'Đang duy trì', paused: 'Tạm ngưng', closed: 'Đã dừng' } as const;
const SHORT_HEALTH = { healthy: 'Xanh, ổn định', watch: 'Vàng, lưu ý', critical: 'Đỏ, cảnh báo' } as const;
const sel = 'field !py-2 !pl-3 !pr-8 !text-[13.5px]';
import type { FilterState, PinColorMode, StartupSector } from '../../types/startup';
import { formatKm } from '../../utils/format';
import { haversineKm } from '../../utils/geo';
import { SectorTile } from '../ui/brand';
import { HealthBadge, SegmentedControl, VerifiedMark, cx } from '../ui/primitives';
import { WardCombobox } from '../ui/WardCombobox';

export const activeFilterCount = (f: FilterState) =>
  (Object.keys(DEFAULT_FILTERS) as (keyof FilterState)[]).filter((k) => k !== 'searchQuery' && f[k] !== DEFAULT_FILTERS[k]).length;

export function Legend({ mode }: { mode: PinColorMode }) {
  const items =
    mode === 'sector'
      ? SECTORS.map((s) => [SECTOR_SHORT[s], SECTOR_COLORS[s]] as const)
      : mode === 'health'
        ? HEALTH_LEVELS.map((l) => [HEALTH_META[l].label, HEALTH_META[l].color] as const)
        : ACTIVITY_STATUSES.map((s) => [ACTIVITY_LABELS[s], ACTIVITY_COLORS[s]] as const);
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-ink-2" aria-label="Chú giải màu ghim">
      {items.map(([label, color]) => (
        <li key={label} className="inline-flex items-center gap-1.5">
          <span className="size-2.5 rounded-full ring-2 ring-white" style={{ background: color }} />
          {label}
        </li>
      ))}
    </ul>
  );
}

export function FloatingFilterBar({
  colorMode,
  setColorMode,
  onPick,
  onCollapse,
  selectedId,
}: {
  colorMode: PinColorMode;
  setColorMode: (m: PinColorMode) => void;
  onPick: (id: string) => void;
  onCollapse: () => void;
  selectedId: string | null;
}) {
  const { filtered, visible, filters, setFilters, resetFilters, role, canSee, myLocation } = useStartup();
  const wardsPresent = useMemo(() => [...new Set(visible.map((e) => e.data.ward))], [visible]);
  const list = useMemo(
    () =>
      [...filtered]
        .map((e) => ({ e, km: myLocation ? haversineKm(myLocation, e.data.coordinates) : null }))
        .sort((a, b) => (a.km ?? 0) - (b.km ?? 0) || a.e.data.modelName.localeCompare(b.e.data.modelName, 'vi')),
    [filtered, myLocation],
  );
  const nActive = activeFilterCount(filters) + (filters.searchQuery ? 1 : 0);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 px-4 pt-4">
        <div>
          <h1 className="text-[19px] font-semibold tracking-tight">Bản đồ số</h1>
          <p className="tnum text-[12.5px] text-ink-2">
            {filtered.length} / {visible.length} mô hình{role === 'public' && ' đã xác minh'}
          </p>
        </div>
        <button type="button" onClick={onCollapse} aria-label="Thu gọn bảng lọc" className="grid size-9 place-items-center rounded-full hover:bg-black/5">
          <PanelLeftClose className="size-[18px]" />
        </button>
      </div>

      <div className="space-y-3 px-4 pt-3">
        <label className="flex h-10 items-center gap-2 rounded-[12px] bg-black/[0.05] px-3">
          <Search className="size-4 text-ink-3" />
          <input
            value={filters.searchQuery}
            onChange={(e) => setFilters({ searchQuery: e.target.value })}
            placeholder="Tìm mô hình, chủ cơ sở, sản phẩm"
            className="w-full bg-transparent text-[14.5px] outline-none placeholder:text-ink-3"
            aria-label="Tìm kiếm"
          />
          {filters.searchQuery && (
            <button type="button" aria-label="Xóa tìm kiếm" onClick={() => setFilters({ searchQuery: '' })}>
              <X className="size-4 text-ink-3" />
            </button>
          )}
        </label>

        <div>
          <p className="mb-1.5 text-[12px] text-ink-3">Tô màu ghim</p>
          <SegmentedControl<PinColorMode>
            ariaLabel="Kiểu tô màu ghim"
            size="sm"
            full
            value={colorMode}
            onChange={setColorMode}
            options={[
              { value: 'status', label: 'Trạng thái' },
              { value: 'sector', label: 'Lĩnh vực' },
              ...(role !== 'public' ? [{ value: 'health' as const, label: 'Sức khỏe' }] : []),
            ]}
          />
          <div className="mt-2">
            <Legend mode={colorMode} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="col-span-2">
            <WardCombobox compact allowAll value={filters.ward} onChange={(v) => setFilters({ ward: v })} onlyNames={wardsPresent} />
          </div>
          <select className={sel} aria-label="Lĩnh vực" value={filters.sector} onChange={(e) => setFilters({ sector: e.target.value as StartupSector | 'all' })}>
            <option value="all">Lĩnh vực</option>
            {SECTORS.map((s) => (
              <option key={s} value={s}>{SECTOR_SHORT[s]}</option>
            ))}
          </select>
          <select className={sel} aria-label="Trạng thái" value={filters.status} onChange={(e) => setFilters({ status: e.target.value as FilterState['status'] })}>
            <option value="all">Trạng thái</option>
            {ACTIVITY_STATUSES.map((s) => (
              <option key={s} value={s}>{SHORT_STATUS[s]}</option>
            ))}
          </select>
          {role === 'manager' && (
            <>
              <select className={sel} aria-label="Sức khỏe" value={filters.healthLevel} onChange={(e) => setFilters({ healthLevel: e.target.value as FilterState['healthLevel'] })}>
                <option value="all">Sức khỏe</option>
                {HEALTH_LEVELS.map((l) => (
                  <option key={l} value={l}>{SHORT_HEALTH[l]}</option>
                ))}
              </select>
              <select className={sel} aria-label="Vay NHCSXH" value={filters.loanStatus} onChange={(e) => setFilters({ loanStatus: e.target.value as FilterState['loanStatus'] })}>
                <option value="all">Vay NHCSXH</option>
                {LOAN_STATUSES.map((s) => (
                  <option key={s} value={s}>{LOAN_LABELS[s]}</option>
                ))}
              </select>
            </>
          )}
          {myLocation && (
            <select className={`${sel} col-span-2`} aria-label="Bán kính gần tôi" value={filters.nearMeRadiusKm ?? ''} onChange={(e) => setFilters({ nearMeRadiusKm: e.target.value ? Number(e.target.value) : null })}>
              <option value="">Gần tôi: mọi khoảng cách</option>
              {[2, 5, 10, 20, 50].map((k) => (
                <option key={k} value={k}>Trong vòng {k} km quanh tôi</option>
              ))}
            </select>
          )}
        </div>
        {nActive > 0 && (
          <button type="button" onClick={() => { resetFilters(); setFilters({ searchQuery: '' }); }} className="text-[13px] font-medium text-brand">
            Xóa {nActive} điều kiện lọc
          </button>
        )}
      </div>

      <ul className="mt-3 min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-3" aria-label="Danh sách mô hình">
        {list.length === 0 && <li className="px-3 py-6 text-center text-[14px] text-ink-2">Không có mô hình khớp bộ lọc.</li>}
        {list.map(({ e, km }) => (
          <li key={e.record.id}>
            <button
              type="button"
              onClick={() => onPick(e.record.id)}
              className={cx('flex w-full items-center gap-3 rounded-[16px] px-2.5 py-2 text-left transition-colors', selectedId === e.record.id ? 'bg-brand-soft' : 'hover:bg-black/[0.04]')}
            >
              <SectorTile sector={e.data.sector} size={36} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 text-[14px] font-medium leading-snug">
                  <span className="truncate">{e.data.modelName}</span>
                  {e.record.verificationStatus === 'verified' && <VerifiedMark className="shrink-0 text-[13px]" />}
                </span>
                <span className="tnum block truncate text-[12px] text-ink-2">
                  {e.data.ward}
                  {km !== null && ` • ${formatKm(km)}`}
                </span>
              </span>
              {canSee(e) && <HealthBadge score={e.health.score} level={e.health.level} />}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
