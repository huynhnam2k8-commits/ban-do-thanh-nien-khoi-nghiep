import { Banknote, Briefcase, GraduationCap, HeartHandshake, Landmark, MapPinned, Megaphone, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useStartup } from '../../context/StartupContext';
import { OUTCOME_TONE, SUPPORT_CATEGORIES, SUPPORT_OUTCOMES } from '../../data/constants';
import type { EnrichedRecord, SupportCategory, SupportOutcome } from '../../types/startup';
import { formatDateTime, uid } from '../../utils/format';
import { Badge, Chip, PillButton } from '../ui/primitives';

export const CATEGORY_ICON: Record<SupportCategory, LucideIcon> = {
  'Tư vấn vốn': Banknote,
  'Tập huấn': GraduationCap,
  'Xúc tiến đầu ra': Megaphone,
  'Hỗ trợ pháp lý/OCOP': Landmark,
  'Thăm thực địa': MapPinned,
  'Kết nối chuyên gia': Briefcase,
  Khác: HeartHandshake,
};

export function SupportLogTab({ e }: { e: EnrichedRecord }) {
  const { role, dispatch, state, toast } = useStartup();
  const [category, setCategory] = useState<SupportCategory>('Thăm thực địa');
  const [summary, setSummary] = useState('');
  const [outcome, setOutcome] = useState<SupportOutcome>('Đang xử lý');
  const logs = [...e.record.supportLogs].reverse();
  const isManager = role === 'manager';

  const submit = () => {
    if (summary.trim().length < 8) return toast('Hãy ghi nội dung hỗ trợ cụ thể hơn (ít nhất vài từ)', 'warning');
    dispatch({
      type: 'addSupportLog',
      id: e.record.id,
      log: { logId: uid('log'), createdAt: new Date().toISOString(), officerName: state.officerName || 'Cán bộ Đoàn', category, summary: summary.trim(), outcome },
    });
    setSummary('');
    toast('Đã ghi nhận lượt hỗ trợ');
  };

  return (
    <div className="pt-3">
      {isManager && (
        <div className="rounded-[20px] bg-white p-4">
          <p className="text-[15px] font-semibold">Ghi nhận hỗ trợ mới</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {SUPPORT_CATEGORIES.map((c) => (
              <Chip key={c} active={category === c} onClick={() => setCategory(c)}>{c}</Chip>
            ))}
          </div>
          <textarea
            value={summary}
            onChange={(ev) => setSummary(ev.target.value)}
            rows={3}
            className="field mt-3 resize-none"
            placeholder="Ví dụ: Hướng dẫn hồ sơ vay vốn tạo việc làm, hẹn kiểm tra lại sau 2 tuần"
            aria-label="Nội dung hỗ trợ"
          />
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Kết quả">
              {SUPPORT_OUTCOMES.map((o) => (
                <Chip key={o} active={outcome === o} onClick={() => setOutcome(o)}>{o}</Chip>
              ))}
            </div>
            <PillButton size="sm" onClick={submit}>Ghi nhận hỗ trợ</PillButton>
          </div>
          <p className="mt-2 text-[12px] text-ink-3">Người ghi: {state.officerName || 'Cán bộ Đoàn'} (đổi trong Cài đặt)</p>
        </div>
      )}

      <ol className="mt-4 space-y-2.5">
        {logs.length === 0 && <li className="rounded-[18px] bg-white px-4 py-6 text-center text-[14px] text-ink-2">Chưa có lượt hỗ trợ nào được ghi nhận.</li>}
        {logs.map((l) => {
          const I = CATEGORY_ICON[l.category];
          return (
            <li key={l.logId} className="flex gap-3 rounded-[18px] bg-white p-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                <I className="size-[18px]" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[14.5px] font-semibold">{l.category}</p>
                  {isManager ? (
                    <select
                      aria-label="Cập nhật kết quả"
                      value={l.outcome ?? 'Đang xử lý'}
                      onChange={(ev) => {
                        dispatch({ type: 'setLogOutcome', id: e.record.id, logId: l.logId, outcome: ev.target.value as SupportOutcome });
                        toast(`Đã chuyển sang “${ev.target.value}”`);
                      }}
                      className="rounded-full border border-hair-strong bg-white px-2.5 py-1 text-[12.5px]"
                    >
                      {SUPPORT_OUTCOMES.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  ) : (
                    <Badge tone={OUTCOME_TONE[l.outcome ?? 'Đang xử lý']}>{l.outcome ?? 'Đang xử lý'}</Badge>
                  )}
                </div>
                <p className="mt-1 text-[14px]">{l.summary}</p>
                <p className="tnum mt-1.5 text-[12px] text-ink-3">{l.officerName} • {formatDateTime(l.createdAt)}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
