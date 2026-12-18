import { Navigation, Plus, Radar, X } from 'lucide-react';
import { useStartup } from '../../context/StartupContext';
import { INVESTMENT_BANDS, LOAN_LABELS, SECTOR_SHORT, investmentBandOf } from '../../data/constants';
import type { EnrichedRecord } from '../../types/startup';
import { formatKm, formatMoneyShort } from '../../utils/format';
import { googleMapsDirectionsTo, haversineKm } from '../../utils/geo';
import { SectorTile } from '../ui/brand';
import { HealthBadge, PillButton, VerifiedMark } from '../ui/primitives';

/** Tầng 1 khi bấm ghim: thông tin nhanh + 3 hành động. */
export function PinCard({ e, onClose, onRadius }: { e: EnrichedRecord; onClose: () => void; onRadius: () => void }) {
  const { role, canSee, myLocation, openRecord, addToRoute } = useStartup();
  const d = e.data;
  const sensitive = canSee(e);
  const band = INVESTMENT_BANDS.find((b) => b.key === investmentBandOf(d.investmentAmount))!.label;
  const rows: [string, string][] = [
    ['Chủ cơ sở', `${d.fullName}${sensitive ? ` • ${d.phone}` : ''}`],
    ['Xã/Phường', d.ward],
    ['Lĩnh vực', SECTOR_SHORT[d.sector]],
    ['Vốn đầu tư', sensitive ? formatMoneyShort(d.investmentAmount) : band],
  ];
  if (sensitive) rows.push(['Vay NHCSXH', LOAN_LABELS[d.nhcsxhLoan.status] + (d.nhcsxhLoan.amount ? ` • ${formatMoneyShort(d.nhcsxhLoan.amount)}` : '')]);
  if (myLocation) rows.push(['Khoảng cách', formatKm(haversineKm(myLocation, d.coordinates))]);

  return (
    <div className="w-full rounded-[22px] bg-white p-4 shadow-lift sm:w-[320px]">
      <div className="flex items-start gap-3">
        <SectorTile sector={d.sector} size={42} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 text-[16px] font-semibold leading-snug tracking-tight">
            <span className="line-clamp-2">{d.modelName}</span>
            {e.record.verificationStatus === 'verified' && <VerifiedMark />}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-1.5">
            {sensitive && <HealthBadge score={e.health.score} level={e.health.level} />}
            {e.record.verificationStatus !== 'verified' && <span className="text-[12px] text-[#B45309]">Chưa xác minh</span>}
          </div>
        </div>
        <button type="button" aria-label="Đóng" onClick={onClose} className="-mr-1 -mt-1 grid size-8 place-items-center rounded-full bg-black/5 text-ink-2 hover:bg-black/10">
          <X className="size-4" />
        </button>
      </div>
      <dl className="mt-3 space-y-1.5 text-[13.5px]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3">
            <dt className="shrink-0 text-ink-3">{k}</dt>
            <dd className="tnum truncate text-right text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3.5 flex flex-wrap gap-2">
        <PillButton size="sm" onClick={() => openRecord(e.record.id)}>Xem thêm</PillButton>
        {role === 'manager' && (
          <PillButton size="sm" variant="secondary" icon={<Plus className="size-3.5" />} onClick={() => addToRoute([e.record.id])}>
            Lộ trình
          </PillButton>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
        <a href={googleMapsDirectionsTo(d.coordinates)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-brand hover:underline">
          <Navigation className="size-3.5" /> Chỉ đường
        </a>
        <button type="button" onClick={onRadius} className="inline-flex items-center gap-1.5 text-[13px] font-medium text-brand hover:underline">
          <Radar className="size-3.5" /> Phân tích bán kính
        </button>
      </div>
    </div>
  );
}
