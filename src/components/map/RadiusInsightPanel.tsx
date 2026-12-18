import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import type { EnrichedRecord } from '../../types/startup';
import type { RadiusInsight } from '../../utils/analytics';
import { formatMoneyShort, formatNumber } from '../../utils/format';
import { SPRING, SegmentedControl } from '../ui/primitives';

export type RadiusKm = 2 | 5 | 10;

export function RadiusInsightPanel({
  km,
  setKm,
  insight,
  center,
  onClose,
}: {
  km: RadiusKm;
  setKm: (k: RadiusKm) => void;
  insight: RadiusInsight;
  center?: EnrichedRecord;
  onClose: () => void;
}) {
  const stats: [string, string, string?][] = [
    ['Mô hình khác', formatNumber(insight.total)],
    ...(center
      ? ([
          ['Cùng lĩnh vực', formatNumber(insight.sameSector), insight.sameSector >= 2 ? 'Cạnh tranh cục bộ cao' : 'Cạnh tranh thấp'],
          ['Bổ trợ, khớp B2B', formatNumber(insight.complementary), insight.complementary ? 'Có thể tạo chuỗi cung ứng' : undefined],
        ] as [string, string, string?][])
      : []),
    ['Việc làm trong vùng', formatNumber(insight.employees)],
    ['Vốn đầu tư tập trung', formatMoneyShort(insight.investment)],
  ];
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      transition={SPRING}
      className="glass pointer-events-auto w-[min(440px,calc(100vw-24px))] rounded-[22px] p-4 shadow-lift"
      role="region"
      aria-label="Phân tích bán kính"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[15px] font-semibold tracking-tight">Phân tích bán kính</p>
          <p className="truncate text-[12.5px] text-ink-2">{center ? `Quanh ${center.data.modelName}` : 'Quanh điểm đã chọn trên bản đồ'}</p>
        </div>
        <SegmentedControl<string>
          ariaLabel="Bán kính"
          size="sm"
          value={String(km)}
          onChange={(v) => setKm(Number(v) as RadiusKm)}
          options={[{ value: '2', label: '2 km' }, { value: '5', label: '5 km' }, { value: '10', label: '10 km' }]}
        />
        <button type="button" aria-label="Đóng phân tích" onClick={onClose} className="grid size-8 shrink-0 place-items-center rounded-full bg-black/5 hover:bg-black/10">
          <X className="size-4" />
        </button>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {stats.map(([k, v, hint]) => (
          <div key={k} className="rounded-[14px] bg-white/80 px-3 py-2">
            <dt className="text-[11.5px] text-ink-3">{k}</dt>
            <dd className="tnum text-[19px] font-semibold tracking-tight">{v}</dd>
            {hint && <dd className="text-[11px] leading-tight text-ink-2">{hint}</dd>}
          </div>
        ))}
      </dl>
    </motion.div>
  );
}
