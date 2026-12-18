import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import { ACTIVITY_LABELS } from '../../data/constants';
import type { EnrichedRecord, StartupSnapshot } from '../../types/startup';
import { diffSnapshots, type DiffItem } from '../../utils/diff';
import { formatDateTime, formatMoneyShort } from '../../utils/format';
import { cx } from '../ui/primitives';

const TONE = {
  up: { cls: 'text-[#15803D] bg-green-soft', I: ArrowUp },
  down: { cls: 'text-[#B91C1C] bg-coral-soft', I: ArrowDown },
  neutral: { cls: 'text-ink-2 bg-black/[0.05]', I: Minus },
};

export function DiffCard({ items }: { items: DiffItem[] }) {
  if (!items.length) return <p className="mt-2 text-[13px] text-ink-3">Không có trường nào thay đổi so với lần trước.</p>;
  return (
    <ul className="mt-2.5 space-y-1.5">
      {items.map((it, i) => {
        const t = TONE[it.tone];
        return (
          <li key={i} className="flex items-start gap-2.5 text-[13.5px]">
            <span className={cx('mt-0.5 grid size-5 shrink-0 place-items-center rounded-full', t.cls)}>
              <t.I className="size-3" />
            </span>
            <span className="min-w-0">
              <span className="font-medium">{it.label}: </span>
              {it.from !== undefined && (
                <span className="tnum">
                  <span className="text-ink-3 line-through decoration-black/20">{it.from}</span> → <span>{it.to}</span>
                </span>
              )}
              {it.detail && <span className={cx('tnum', it.from !== undefined && 'ml-1.5 text-ink-2')}>{it.from !== undefined ? `(${it.detail})` : it.detail}</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function SnapshotItem({ s, prev, last }: { s: StartupSnapshot; prev?: StartupSnapshot; last: boolean }) {
  return (
    <li className="relative pl-8">
      {!last && <span className="absolute bottom-[-14px] left-[11px] top-7 w-px bg-hair-strong" />}
      <span className={cx('absolute left-0 top-1 grid size-[23px] place-items-center rounded-full text-[11px] font-bold text-white', prev ? 'bg-brand' : 'bg-ink')}>{s.version}</span>
      <div className="rounded-[18px] bg-white p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-[15px] font-semibold">{s.version === 1 ? 'Khai báo lần đầu' : `Cập nhật lần ${s.version}`}</p>
          <p className="tnum text-[12.5px] text-ink-3">{formatDateTime(s.recordedAt)}</p>
        </div>
        <p className="text-[12.5px] text-ink-2">{s.updatedBy === 'manager' ? 'Cán bộ nhập hộ' : 'Thanh niên tự cập nhật'}</p>
        {s.updateNote && s.updateNote !== 'Khai báo lần đầu' && <p className="mt-2 text-[14px] text-ink">“{s.updateNote}”</p>}
        {prev ? (
          <DiffCard items={diffSnapshots(prev.data, s.data)} />
        ) : (
          <p className="tnum mt-2 text-[13px] text-ink-2">
            Trạng thái {ACTIVITY_LABELS[s.data.activityStatus].toLowerCase()}, vốn {formatMoneyShort(s.data.investmentAmount)}, {s.data.totalEmployees ?? 0} lao động.
          </p>
        )}
      </div>
    </li>
  );
}

export function HistoryTimelineTab({ e }: { e: EnrichedRecord }) {
  const snaps = e.record.snapshots;
  const ordered = snaps.map((s, i) => ({ s, prev: snaps[i - 1] })).reverse();
  return (
    <div className="pt-3">
      <p className="mb-3 px-1 text-[13px] text-ink-2">Mỗi lần cập nhật được lưu thành một mốc riêng; dữ liệu cũ không bị ghi đè.</p>
      <ol className="space-y-3.5">
        {ordered.map(({ s, prev }, i) => (
          <SnapshotItem key={s.snapshotId} s={s} prev={prev} last={i === ordered.length - 1} />
        ))}
      </ol>
    </div>
  );
}
