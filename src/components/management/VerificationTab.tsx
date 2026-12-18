import { BadgeCheck, Eye, PenLine } from 'lucide-react';
import { useState } from 'react';
import { useStartup } from '../../context/StartupContext';
import { SECTOR_SHORT, VERIFICATION_LABELS } from '../../data/constants';
import type { EnrichedRecord } from '../../types/startup';
import { formatDate, formatMoneyShort } from '../../utils/format';
import { SectorTile } from '../ui/brand';
import { Badge, EmptyState, HealthBadge, PillButton } from '../ui/primitives';

function QueueCard({ e }: { e: EnrichedRecord }) {
  const { dispatch, toast, openRecord } = useStartup();
  const [asking, setAsking] = useState(false);
  const [note, setNote] = useState(e.record.verificationNote ?? '');
  const d = e.data;
  return (
    <li className="rounded-[22px] bg-white p-4 shadow-tile sm:p-5">
      <div className="flex items-start gap-3">
        <SectorTile sector={d.sector} size={44} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[16px] font-semibold">{d.modelName}</p>
            <Badge tone={e.record.verificationStatus === 'pending' ? 'amber' : 'coral'}>{VERIFICATION_LABELS[e.record.verificationStatus]}</Badge>
            <HealthBadge score={e.health.score} level={e.health.level} />
          </div>
          <p className="text-[13px] text-ink-2">{d.fullName} • {d.phone} • {d.ward}</p>
          <p className="tnum mt-1.5 text-[13.5px] text-ink">
            {SECTOR_SHORT[d.sector]}, vốn {formatMoneyShort(d.investmentAmount)}, {d.totalEmployees ?? 0} lao động. Gửi ngày {formatDate(e.latest.recordedAt)}.
          </p>
          <p className="tnum text-[12px] text-ink-3">Ghim GPS: {d.coordinates.lat.toFixed(5)}, {d.coordinates.lng.toFixed(5)}</p>
          {e.record.verificationStatus === 'needs_revision' && e.record.verificationNote && (
            <p className="mt-2 rounded-[12px] bg-amber-soft px-3 py-2 text-[13px] text-[#92400E]">Đã yêu cầu: {e.record.verificationNote}</p>
          )}
        </div>
      </div>
      {asking && (
        <div className="mt-3">
          <textarea className="field resize-none" rows={2} value={note} onChange={(ev) => setNote(ev.target.value)} placeholder="Nêu rõ cần bổ sung gì, ví dụ: ảnh giấy đăng ký hộ kinh doanh, ghim lại vị trí cơ sở" aria-label="Nội dung yêu cầu bổ sung" />
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        <PillButton
          size="sm"
          variant="green"
          icon={<BadgeCheck className="size-4" />}
          onClick={() => {
            dispatch({ type: 'setVerification', id: e.record.id, status: 'verified' });
            toast(`Đã xác minh và cấp tích xanh cho “${d.modelName}”`);
          }}
        >
          Xác minh & Cấp tích xanh
        </PillButton>
        {asking ? (
          <PillButton
            size="sm"
            variant="danger"
            onClick={() => {
              if (note.trim().length < 6) return toast('Hãy ghi rõ nội dung cần bổ sung', 'warning');
              dispatch({ type: 'setVerification', id: e.record.id, status: 'needs_revision', note: note.trim() });
              setAsking(false);
              toast('Đã gửi yêu cầu bổ sung. Thanh niên sẽ thấy ở mục Khai báo.');
            }}
          >
            Gửi yêu cầu bổ sung
          </PillButton>
        ) : (
          <PillButton size="sm" variant="secondary" icon={<PenLine className="size-4" />} onClick={() => setAsking(true)}>Yêu cầu bổ sung</PillButton>
        )}
        <PillButton size="sm" variant="ghost" icon={<Eye className="size-4" />} onClick={() => openRecord(e.record.id)}>Xem hồ sơ</PillButton>
      </div>
    </li>
  );
}

export function VerificationTab() {
  const { visible, dispatch, toast } = useStartup();
  const queue = visible.filter((e) => e.record.verificationStatus !== 'verified').sort((a, b) => a.latest.recordedAt.localeCompare(b.latest.recordedAt));
  const verified = visible.filter((e) => e.record.verificationStatus === 'verified');
  return (
    <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
      <div>
        <p className="mb-3 text-[14px] text-ink-2">Hồ sơ chờ duyệt hoặc cần bổ sung, cũ nhất lên đầu.</p>
        {queue.length === 0 ? (
          <div className="rounded-[22px] bg-white shadow-tile">
            <EmptyState icon={<BadgeCheck className="size-6" />} title="Đã duyệt hết">Không còn hồ sơ nào đang chờ.</EmptyState>
          </div>
        ) : (
          <ul className="space-y-3">
            {queue.map((e) => <QueueCard key={e.record.id} e={e} />)}
          </ul>
        )}
      </div>
      <div className="rounded-[22px] bg-white p-4 shadow-tile sm:p-5">
        <p className="text-[15px] font-semibold">Hiển thị ở chế độ Công khai</p>
        <p className="text-[12.5px] text-ink-3">Chỉ hồ sơ đã xác minh mới có thể công khai. Tắt để ẩn tạm khỏi trang trình diễn.</p>
        <ul className="mt-3 divide-y divide-hair">
          {verified.map((e) => (
            <li key={e.record.id} className="flex items-center gap-3 py-2.5">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-medium">{e.data.modelName}</span>
                <span className="block text-[12px] text-ink-3">{e.data.ward}</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={e.record.isPublicListed}
                aria-label={`Công khai ${e.data.modelName}`}
                onClick={() => {
                  dispatch({ type: 'setPublicListed', id: e.record.id, value: !e.record.isPublicListed });
                  toast(e.record.isPublicListed ? 'Đã ẩn khỏi chế độ Công khai' : 'Đã hiện ở chế độ Công khai');
                }}
                className={`relative h-[26px] w-[44px] shrink-0 rounded-full transition-colors ${e.record.isPublicListed ? 'bg-green' : 'bg-black/15'}`}
              >
                <span className={`absolute top-[3px] size-5 rounded-full bg-white shadow transition-[left] ${e.record.isPublicListed ? 'left-[21px]' : 'left-[3px]'}`} />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
