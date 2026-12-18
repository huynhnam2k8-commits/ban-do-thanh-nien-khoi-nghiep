import { Globe, Lock, MapPinned, MessageCircle, Navigation, Phone, Plus, QrCode, Video } from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { useStartup } from '../../context/StartupContext';
import {
  ACTIVITY_COLORS,
  ACTIVITY_LABELS,
  HEALTH_META,
  INVESTMENT_BANDS,
  LOAN_LABELS,
  PROFIT_LABELS,
  investmentBandOf,
} from '../../data/constants';
import type { EnrichedRecord } from '../../types/startup';
import { ageGroup, calcAge, formatDate, formatKm, formatMoneyShort, formatVND, phoneDigits } from '../../utils/format';
import { googleMapsDirectionsTo } from '../../utils/geo';
import { parseReason } from '../../utils/healthScore';
import { findEcosystemMatches } from '../../utils/matching';
import { SectorTile } from '../ui/brand';
import { Badge, HealthRing, PillButton, VerifiedMark, cx } from '../ui/primitives';
import { Lightbox } from './Lightbox';
import { QrPassModal } from './QrPassModal';

export function InsetGroup({ title, children, footer }: { title?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <section className="mt-5">
      {title && <h3 className="mb-1.5 px-4 text-[13px] font-medium text-ink-2">{title}</h3>}
      <div className="divide-y divide-hair overflow-hidden rounded-[20px] bg-white">{children}</div>
      {footer && <p className="mt-1.5 px-4 text-[12px] text-ink-3">{footer}</p>}
    </section>
  );
}

export function Row({ label, children, mono }: { label: string; children: ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 px-4 py-3 text-[14.5px]">
      <span className="shrink-0 text-ink-2">{label}</span>
      <span className={cx('min-w-0 text-right text-ink', mono && 'tnum')}>{children}</span>
    </div>
  );
}

const Hidden = ({ text = 'Ẩn để bảo vệ quyền riêng tư' }: { text?: string }) => (
  <span className="inline-flex items-center gap-1 text-ink-3">
    <Lock className="size-3.5" /> {text}
  </span>
);

const Tags = ({ items, tone = 'neutral' }: { items?: string[]; tone?: 'neutral' | 'blue' | 'green' | 'amber' }) =>
  items?.length ? (
    <div className="flex flex-wrap justify-end gap-1.5">
      {items.map((t) => (
        <Badge key={t} tone={tone}>{t}</Badge>
      ))}
    </div>
  ) : (
    <span className="text-ink-3">Chưa khai</span>
  );

export function HealthCard({ e }: { e: EnrichedRecord }) {
  const meta = HEALTH_META[e.health.level];
  return (
    <div className="mt-3 rounded-[20px] bg-white p-4">
      <div className="flex items-center gap-4">
        <HealthRing score={e.health.score} level={e.health.level} size={84} stroke={9} />
        <div>
          <p className="text-[13px] text-ink-2">Điểm sức khỏe mô hình</p>
          <p className="text-[18px] font-semibold" style={{ color: meta.color }}>{meta.label}</p>
          <p className="text-[12.5px] text-ink-3">
            Cập nhật {e.daysSinceUpdate === 0 ? 'hôm nay' : `${e.daysSinceUpdate} ngày trước`}
            {e.health.isStale90Days && ', đã quá hạn 90 ngày'}
          </p>
        </div>
      </div>
      <ul className="mt-3 space-y-1 border-t border-hair pt-3" aria-label="Lý do cộng trừ điểm">
        {e.health.reasons.map((r) => {
          const { points, text } = parseReason(r);
          return (
            <li key={r} className="flex items-center justify-between gap-3 text-[13px]">
              <span className="text-ink-2">{text}</span>
              <span className={cx('tnum font-semibold', points > 0 && text !== 'Điểm nền' ? 'text-[#15803D]' : points < 0 ? 'text-coral' : 'text-ink')}>
                {points > 0 ? '+' : points < 0 ? '−' : ''}
                {Math.abs(points)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function EcosystemMatches({ e, title = 'Gợi ý đối tác kết nối nội bộ' }: { e: EnrichedRecord; title?: string }) {
  const { visible, openRecord } = useStartup();
  const matches = useMemo(() => findEcosystemMatches(e, visible), [e, visible]);
  return (
    <InsetGroup title={title} footer="Tính từ nhu cầu ↔ năng lực cung cấp đã khai, ngành bổ trợ và khoảng cách.">
      {matches.length === 0 && <p className="px-4 py-4 text-[14px] text-ink-2">Chưa tìm thấy đối tác phù hợp. Hãy khai mục “Kết nối hệ sinh thái” ở phiếu khảo sát.</p>}
      {matches.map((m) => (
        <button key={m.item.record.id} type="button" onClick={() => openRecord(m.item.record.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-canvas">
          <SectorTile sector={m.item.data.sector} size={38} />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-1 text-[14.5px] font-medium">
              <span className="truncate">{m.item.data.modelName}</span>
              {m.item.record.verificationStatus === 'verified' && <VerifiedMark className="shrink-0 text-[13px]" />}
            </span>
            <span className="tnum block text-[12.5px] text-ink-2">{m.summary}</span>
            {m.reasons.length > 1 && <span className="block truncate text-[12px] text-ink-3">{m.reasons.slice(1).join(', ')}</span>}
          </span>
          <span className="tnum shrink-0 text-[12px] text-ink-3">{formatKm(m.distanceKm)}</span>
        </button>
      ))}
    </InsetGroup>
  );
}

export function ProfileTab({ e }: { e: EnrichedRecord }) {
  const { canSee, role, showOnMap, addToRoute, toast } = useStartup();
  const [qr, setQr] = useState(false);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const d = e.data;
  const full = canSee(e);
  const age = calcAge(d.dob);
  const band = INVESTMENT_BANDS.find((b) => b.key === investmentBandOf(d.investmentAmount))!.label;
  const zalo = `https://zalo.me/${phoneDigits(d.phone)}`;

  const call = () => {
    if (e.record.isDemoData) return toast('Đây là hồ sơ minh họa, số điện thoại không có thật', 'info');
    location.href = `tel:${phoneDigits(d.phone)}`;
  };

  return (
    <div>
      {role === 'manager' && e.record.verificationStatus === 'needs_revision' && e.record.verificationNote && (
        <div className="mt-3 rounded-[18px] bg-amber-soft px-4 py-3 text-[14px] text-[#92400E]">
          <b>Đã yêu cầu bổ sung:</b> {e.record.verificationNote}
        </div>
      )}
      {full && <HealthCard e={e} />}

      <div className="mt-4 flex flex-wrap gap-2">
        <PillButton size="sm" icon={<QrCode className="size-4" />} onClick={() => setQr(true)}>Thẻ QR định danh</PillButton>
        <PillButton size="sm" variant="secondary" icon={<MapPinned className="size-4" />} onClick={() => showOnMap(e.record.id)}>Xem trên bản đồ</PillButton>
        {role === 'manager' && (
          <PillButton size="sm" variant="secondary" icon={<Plus className="size-4" />} onClick={() => addToRoute([e.record.id])}>Lộ trình</PillButton>
        )}
      </div>

      <InsetGroup title="Liên hệ & định danh">
        <Row label="Chủ cơ sở">{d.fullName}</Row>
        {d.position && <Row label="Chức vụ">{d.position}</Row>}
        {full && d.gender && <Row label="Giới tính">{d.gender}</Row>}
        <Row label="Ngày sinh" mono>{full ? `${formatDate(d.dob)} (${age} tuổi, nhóm ${ageGroup(age)})` : <Hidden />}</Row>
        {d.unionStatus && <Row label="Đoàn – Hội">{d.unionStatus}</Row>}
        <Row label="SĐT / Zalo" mono>
          {full ? (
            <span className="inline-flex flex-wrap items-center justify-end gap-2">
              {d.phone}
              <button type="button" onClick={call} className="inline-flex h-7 items-center gap-1 rounded-full bg-green-soft px-2.5 text-[12.5px] font-medium text-[#15803D]">
                <Phone className="size-3.5" /> Gọi
              </button>
              <a href={e.record.isDemoData ? undefined : zalo} onClick={e.record.isDemoData ? () => toast('Đây là hồ sơ minh họa, Zalo không có thật', 'info') : undefined} target="_blank" rel="noreferrer" className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-full bg-brand-soft px-2.5 text-[12.5px] font-medium text-brand-deep">
                <MessageCircle className="size-3.5" /> Zalo
              </a>
            </span>
          ) : (
            <Hidden />
          )}
        </Row>
      </InsetGroup>

      <InsetGroup title="Vị trí cơ sở">
        <Row label="Xã/Phường">{d.ward}</Row>
        <Row label="Địa chỉ">{full ? d.address : <Hidden text="Xem ghim trên bản đồ" />}</Row>
        <div className="flex gap-2 px-4 py-3">
          <a href={googleMapsDirectionsTo(d.coordinates)} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-full bg-brand-soft px-3.5 text-[13px] font-medium text-brand-deep">
            <Navigation className="size-3.5" /> Chỉ đường
          </a>
        </div>
      </InsetGroup>

      <InsetGroup title="Mô hình & hiệu quả hoạt động">
        <Row label="Lĩnh vực">{d.sector}</Row>
        <Row label="Sản phẩm chủ lực">{d.products}</Row>
        {d.legalForm && <Row label="Hình thức pháp lý">{d.legalForm}</Row>}
        {d.foundedYear && <Row label="Năm thành lập" mono>{d.foundedYear}</Row>}
        <Row label="Chứng nhận"><Tags items={d.certifications?.filter((c) => c !== 'Chưa có')} tone="green" /></Row>
        <Row label="Trạng thái">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: ACTIVITY_COLORS[d.activityStatus] }} />
            {ACTIVITY_LABELS[d.activityStatus]}
          </span>
        </Row>
        <Row label="Quy mô đầu tư" mono>{full ? formatVND(d.investmentAmount) : band}</Row>
        {full && d.monthlyRevenueBand && <Row label="Doanh thu/tháng">{d.monthlyRevenueBand}</Row>}
        {full && d.profitStatus && <Row label="Tài chính">{PROFIT_LABELS[d.profitStatus]}</Row>}
        <Row label="Lao động" mono>
          {d.totalEmployees ?? 0} người{d.youthEmployees ? `, ${d.youthEmployees} thanh niên` : ''}
        </Row>
        <Row label="Kênh bán hàng"><Tags items={d.salesChannels} /></Row>
      </InsetGroup>

      {full && (
        <InsetGroup title="Vốn vay Ngân hàng Chính sách xã hội">
          <Row label="Tình trạng">{LOAN_LABELS[d.nhcsxhLoan.status]}</Row>
          {d.nhcsxhLoan.status !== 'none' && (
            <>
              <Row label="Số tiền" mono>{d.nhcsxhLoan.amount ? formatVND(d.nhcsxhLoan.amount) : 'Chưa khai'}</Row>
              <Row label={d.nhcsxhLoan.status === 'borrowed' ? 'Năm vay' : 'Dự kiến'}>{d.nhcsxhLoan.yearOrTimeline || 'Chưa khai'}</Row>
              <Row label="Mục đích">{d.nhcsxhLoan.purpose || 'Chưa khai'}</Row>
            </>
          )}
          <Row label="Nguồn vốn khác"><Tags items={d.otherFundingSources} /></Row>
        </InsetGroup>
      )}

      {full && (
        <InsetGroup title="Thuận lợi, khó khăn và đề xuất">
          <div className="px-4 py-3">
            <p className="mb-1.5 text-[13px] text-ink-2">Thuận lợi</p>
            <div className="flex flex-wrap gap-1.5">{d.advantageTags.map((t) => <Badge key={t} tone="green">{t}</Badge>)}</div>
            {d.advantagesDetail && <p className="mt-2 text-[14.5px]">{d.advantagesDetail}</p>}
          </div>
          <div className="px-4 py-3">
            <p className="mb-1.5 text-[13px] text-ink-2">Khó khăn</p>
            <div className="flex flex-wrap gap-1.5">{d.difficultyTags.map((t) => <Badge key={t} tone="amber">{t}</Badge>)}</div>
            {d.difficultiesDetail && <p className="mt-2 text-[14.5px]">{d.difficultiesDetail}</p>}
          </div>
          <div className="px-4 py-3">
            <p className="mb-1.5 text-[13px] text-ink-2">Nhu cầu hỗ trợ từ Đoàn – Hội</p>
            <Tags items={d.supportNeeds} tone="blue" />
          </div>
          {d.recommendations && (
            <div className="px-4 py-3">
              <p className="mb-1.5 text-[13px] text-ink-2">Kiến nghị, đề xuất</p>
              <blockquote className="border-l-2 border-brand pl-3 text-[14.5px] text-ink">{d.recommendations}</blockquote>
            </div>
          )}
        </InsetGroup>
      )}

      {(d.mediaUrls?.length || full) && (
        <InsetGroup title="Ảnh mô hình, sản phẩm">
          {d.mediaUrls?.length ? (
            <div className="grid grid-cols-3 gap-2 p-3">
              {d.mediaUrls.map((src, i) => (
                <button key={i} type="button" onClick={() => setLightbox(i)} className="aspect-square overflow-hidden rounded-[14px] bg-canvas" aria-label={`Xem ảnh ${i + 1}`}>
                  <img src={src} alt={`${d.modelName}, ảnh ${i + 1}`} className="size-full object-cover transition-transform hover:scale-105" />
                </button>
              ))}
            </div>
          ) : (
            <p className="px-4 py-3 text-[14px] text-ink-3">Chưa có ảnh. Có thể thêm tối đa 3 ảnh khi cập nhật định kỳ.</p>
          )}
        </InsetGroup>
      )}

      {(d.socialLinks?.facebook || d.socialLinks?.tiktok || d.socialLinks?.website) && (
        <InsetGroup title="Kênh số">
          {(
            [
              ['facebook', 'Facebook', MessageCircle],
              ['tiktok', 'TikTok', Video],
              ['website', 'Website', Globe],
            ] as const
          ).map(([k, label, I]) =>
            d.socialLinks?.[k] ? (
              <a key={k} href={d.socialLinks[k]} target="_blank" rel="noreferrer" className="flex items-center gap-3 px-4 py-3 text-[14.5px] text-brand hover:bg-canvas">
                <I className="size-4" /> {label}
                <span className="ml-auto truncate text-[12.5px] text-ink-3">{d.socialLinks[k]!.replace(/^https?:\/\//, '')}</span>
              </a>
            ) : null,
          )}
        </InsetGroup>
      )}

      <EcosystemMatches e={e} />

      <p className="mt-5 px-1 text-[12px] text-ink-3">
        Mã hồ sơ {e.record.id} • Ghi nhận từ {formatDate(e.record.createdAt)}
        {full && ` • Vốn: ${formatMoneyShort(d.investmentAmount)}`}
      </p>

      <QrPassModal e={e} open={qr} onClose={() => setQr(false)} />
      {d.mediaUrls && lightbox !== null && <Lightbox images={d.mediaUrls} index={lightbox} onIndex={setLightbox} onClose={() => setLightbox(null)} alt={d.modelName} />}
    </div>
  );
}
