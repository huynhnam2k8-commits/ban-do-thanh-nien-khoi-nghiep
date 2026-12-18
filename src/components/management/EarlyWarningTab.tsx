import { HeartHandshake, MapPinned, Phone, Plus } from 'lucide-react';
import { useState } from 'react';
import { useStartup } from '../../context/StartupContext';
import { SECTOR_SHORT } from '../../data/constants';
import type { EnrichedRecord } from '../../types/startup';
import { earlyWarnings, warningSummary } from '../../utils/analytics';
import { phoneDigits } from '../../utils/format';
import { HealthRing, PillButton, SegmentedControl, cx } from '../ui/primitives';

type Scope = 'all' | 'critical' | 'watch' | 'priority';

export function EarlyWarningTab() {
  const { filtered, openRecord, showOnMap, addToRoute, toast, state } = useStartup();
  const [scope, setScope] = useState<Scope>('all');
  const list = earlyWarnings(filtered);
  const shown = list.filter((e) => scope === 'all' || (scope === 'priority' ? e.record.isFlaggedPriority : e.health.level === scope));
  const stats = [
    ['Cảnh báo đỏ', list.filter((e) => e.health.level === 'critical').length, '#EF4444'],
    ['Cần lưu ý', list.filter((e) => e.health.level === 'watch').length, '#F59E0B'],
    ['Quá 90 ngày', filtered.filter((e) => e.health.isStale90Days).length, '#6366F1'],
    ['Đánh dấu ưu tiên', filtered.filter((e) => e.record.isFlaggedPriority).length, '#0071E3'],
  ] as const;

  const call = (e: EnrichedRecord) => {
    if (e.record.isDemoData) return toast('Hồ sơ minh họa: số điện thoại không có thật', 'info');
    location.href = `tel:${phoneDigits(e.data.phone)}`;
  };

  return (
    <div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(([label, n, c]) => (
          <div key={label} className="rounded-[20px] bg-white p-4 shadow-tile">
            <p className="text-[13px] font-medium" style={{ color: c }}>{label}</p>
            <p className="tnum mt-1 text-[28px] font-bold leading-none">{n}</p>
          </div>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-ink-2">Xếp theo mức cấp bách: điểm thấp nhất và lâu chưa cập nhật nhất lên đầu.</p>
        <SegmentedControl<Scope>
          ariaLabel="Lọc cảnh báo"
          size="sm"
          value={scope}
          onChange={setScope}
          options={[
            { value: 'all', label: 'Tất cả' },
            { value: 'critical', label: 'Đỏ' },
            { value: 'watch', label: 'Vàng' },
            { value: 'priority', label: 'Ưu tiên' },
          ]}
        />
      </div>
      <ul className="mt-4 space-y-3">
        {shown.length === 0 && <li className="rounded-[20px] bg-white px-5 py-10 text-center text-[15px] text-ink-2">Không có mô hình nào trong nhóm này. Tín hiệu tốt.</li>}
        {shown.map((e) => (
          <li key={e.record.id} className="flex flex-col gap-4 rounded-[22px] bg-white p-4 shadow-tile sm:flex-row sm:items-center sm:p-5">
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <HealthRing score={e.health.score} level={e.health.level} size={56} stroke={6} />
              <div className="min-w-0">
                <button type="button" onClick={() => openRecord(e.record.id)} className="text-left text-[16px] font-semibold leading-snug hover:text-brand">
                  {e.data.modelName}
                </button>
                <p className="text-[13px] text-ink-2">
                  {e.data.fullName} • {e.data.ward} • {SECTOR_SHORT[e.data.sector]}
                </p>
                <p className={cx('mt-1 text-[14px] font-medium', e.health.level === 'critical' ? 'text-[#B91C1C]' : 'text-[#B45309]')}>{warningSummary(e)}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 sm:justify-end">
              <PillButton size="sm" icon={<HeartHandshake className="size-4" />} onClick={() => openRecord(e.record.id, 'support')}>Ghi nhận hỗ trợ</PillButton>
              <PillButton size="sm" variant="secondary" icon={<Phone className="size-4" />} onClick={() => call(e)}>Gọi liên hệ</PillButton>
              <PillButton size="sm" variant="secondary" icon={<MapPinned className="size-4" />} onClick={() => showOnMap(e.record.id)}>Xem trên bản đồ</PillButton>
              <PillButton size="sm" variant="ghost" icon={<Plus className="size-4" />} onClick={() => addToRoute([e.record.id])} disabled={state.routeIds.includes(e.record.id)}>
                {state.routeIds.includes(e.record.id) ? 'Đã trong lộ trình' : 'Lộ trình'}
              </PillButton>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
