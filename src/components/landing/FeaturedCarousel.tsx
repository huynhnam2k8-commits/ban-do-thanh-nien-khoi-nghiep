import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, MapPinned, QrCode } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useStartup } from '../../context/StartupContext';
import { SECTOR_COLORS, SECTOR_SHORT } from '../../data/constants';
import type { EnrichedRecord } from '../../types/startup';
import { QrPassModal } from '../drawer/QrPassModal';
import { SectorTile } from '../ui/brand';
import { Badge, HealthBadge, PillButton, VerifiedMark } from '../ui/primitives';
import { reveal } from './BentoShowcase';

export function FeaturedCarousel() {
  const { visible, canSee, showOnMap, openRecord } = useStartup();
  const [qr, setQr] = useState<EnrichedRecord | null>(null);
  const track = useRef<HTMLUListElement>(null);
  const items = useMemo(
    () => visible.filter((e) => e.record.verificationStatus === 'verified' && e.record.isPublicListed && e.data.activityStatus !== 'closed').sort((a, b) => b.health.score - a.health.score).slice(0, 8),
    [visible],
  );
  const scroll = (dir: number) => track.current?.scrollBy({ left: dir * 340, behavior: 'smooth' });

  if (!items.length) return null;
  return (
    <section className="bg-canvas py-12 sm:py-24">
      <div className="mx-auto max-w-[1180px] px-5">
        <motion.div {...reveal} className="flex items-end justify-between gap-6">
          <div className="max-w-[640px]">
            <h2 className="text-section">Mô hình tiêu biểu.</h2>
            <p className="mt-3 text-[17px] text-ink-2 sm:text-[19px]">Những cơ sở đã được cán bộ xác minh, sẵn sàng giới thiệu sản phẩm và đón khách.</p>
          </div>
          <div className="hidden gap-2 sm:flex">
            <button type="button" aria-label="Xem mô hình trước" onClick={() => scroll(-1)} className="grid size-11 place-items-center rounded-full bg-black/[0.07] hover:bg-black/[0.11]">
              <ChevronLeft className="size-5" />
            </button>
            <button type="button" aria-label="Xem mô hình tiếp theo" onClick={() => scroll(1)} className="grid size-11 place-items-center rounded-full bg-black/[0.07] hover:bg-black/[0.11]">
              <ChevronRight className="size-5" />
            </button>
          </div>
        </motion.div>
      </div>
      <ul ref={track} className="no-scrollbar relative mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-5 pb-6 sm:gap-5 xl:px-[max(20px,calc((100vw-1180px)/2+20px))]">
        {items.map((e) => (
          <li key={e.record.id} className="w-[290px] shrink-0 snap-start sm:w-[320px]">
            <article className="flex h-full flex-col overflow-hidden rounded-[28px] bg-white shadow-tile transition-shadow duration-300 hover:shadow-tile-hover">
              <button type="button" onClick={() => openRecord(e.record.id)} className="relative grid h-[150px] place-items-center text-left" style={{ background: `linear-gradient(145deg, ${SECTOR_COLORS[e.data.sector]}2e, ${SECTOR_COLORS[e.data.sector]}0d)` }} aria-label={`Mở hồ sơ ${e.data.modelName}`}>
                <SectorTile sector={e.data.sector} size={76} className="bg-white/70 shadow-tile" />
                <span className="absolute left-4 top-4 rounded-full bg-white/80 px-2.5 py-1 text-[12px] font-medium text-ink-2">{SECTOR_SHORT[e.data.sector]}</span>
              </button>
              <div className="flex flex-1 flex-col p-5">
                <h3 className="flex items-start gap-1.5 text-[18px] font-semibold leading-snug tracking-tight">
                  <span className="line-clamp-2">{e.data.modelName}</span>
                  <VerifiedMark className="mt-1 shrink-0" />
                </h3>
                <p className="mt-1 text-[14px] text-ink-2">{e.data.ward}</p>
                <p className="mt-2 line-clamp-2 text-[14px] text-ink">{e.data.products}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {canSee(e) && <HealthBadge score={e.health.score} level={e.health.level} />}
                  {e.data.certifications?.filter((c) => c !== 'Chưa có').slice(0, 2).map((c) => <Badge key={c} tone="green">{c}</Badge>)}
                </div>
                <div className="mt-auto flex gap-2 pt-5">
                  <PillButton size="sm" variant="secondary" icon={<QrCode className="size-4" />} onClick={() => setQr(e)}>Thẻ QR</PillButton>
                  <PillButton size="sm" icon={<MapPinned className="size-4" />} onClick={() => showOnMap(e.record.id)}>Xem trên bản đồ</PillButton>
                </div>
              </div>
            </article>
          </li>
        ))}
      </ul>
      {qr && <QrPassModal e={qr} open onClose={() => setQr(null)} />}
    </section>
  );
}
