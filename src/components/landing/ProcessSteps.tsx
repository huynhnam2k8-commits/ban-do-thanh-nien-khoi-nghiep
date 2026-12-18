import { motion } from 'framer-motion';
import { LocateFixed, MapPin } from 'lucide-react';
import { useMemo } from 'react';
import { useStartup } from '../../context/StartupContext';
import { earlyWarnings, warningSummary } from '../../utils/analytics';
import { findEcosystemMatches } from '../../utils/matching';
import { SectorTile } from '../ui/brand';
import { HealthRing } from '../ui/primitives';
import { reveal } from './BentoShowcase';

export function ProcessSteps() {
  const { visible, role } = useStartup();
  // chỉ cán bộ thấy tên mô hình đang bị cảnh báo; vai trò khác xem ví dụ minh họa
  const warn = useMemo(() => (role === 'manager' ? earlyWarnings(visible)[0] : undefined), [visible, role]);
  const match = useMemo(() => {
    for (const e of visible) {
      const m = findEcosystemMatches(e, visible, 1)[0];
      if (m && m.reasons[0]?.startsWith('Cung cấp') && m.distanceKm < 15) return { a: e, m };
    }
    return null;
  }, [visible]);

  const steps = [
    {
      n: '01',
      title: 'Khai báo & Định vị GPS',
      text: 'Thanh niên tự điền phiếu 3 bước trên điện thoại trong 2–3 phút và ghim đúng vị trí cơ sở bằng GPS.',
      visual: (
        <div className="relative mx-auto h-[150px] w-full max-w-[200px] rounded-[26px] border border-hair bg-white p-3 shadow-tile">
          <div className="grid h-[86px] place-items-center rounded-[16px] bg-[linear-gradient(135deg,#E8F3FF,#F0FDF4)]">
            <MapPin className="size-9 fill-brand/15 text-brand" />
          </div>
          <div className="mt-2.5 flex h-8 items-center justify-center gap-1.5 rounded-full bg-brand text-[12.5px] font-medium text-white">
            <LocateFixed className="size-3.5" /> Lấy vị trí hiện tại
          </div>
        </div>
      ),
    },
    {
      n: '02',
      title: 'Cảnh báo sớm & Lưu lịch sử',
      text: 'Mỗi lần cập nhật thành một mốc riêng. Điểm sức khỏe 0–100 bật đỏ khi mô hình tạm ngưng, nợ đọng hoặc lâu không báo cáo.',
      visual: (
        <div className="mx-auto flex w-full max-w-[260px] items-center gap-3 rounded-[22px] border border-hair bg-white p-3.5 shadow-tile">
          <HealthRing score={warn?.health.score ?? 38} level={warn?.health.level ?? 'critical'} size={64} stroke={7} />
          <div className="min-w-0 text-left">
            <p className="truncate text-[13.5px] font-semibold">{warn ? warn.data.modelName : 'Ví dụ minh họa'}</p>
            <p className="line-clamp-2 text-[12px] leading-snug text-[#B91C1C]">{warn ? warningSummary(warn) : 'Tạm ngưng + 120 ngày chưa cập nhật + thiếu vốn mở rộng'}</p>
          </div>
        </div>
      ),
    },
    {
      n: '03',
      title: 'Đồng hành & Kết nối hệ sinh thái',
      text: 'Cán bộ ghi nhận từng lượt hỗ trợ, lập lộ trình đi thực địa và ghép các mô hình bổ trợ nhau thành chuỗi cung ứng tại chỗ.',
      visual: match ? (
        <div className="mx-auto w-full max-w-[260px] rounded-[22px] border border-hair bg-white p-3.5 shadow-tile">
          <div className="flex items-center justify-between">
            <SectorTile sector={match.a.data.sector} size={40} />
            <span className="mx-2 h-px flex-1 border-t-2 border-dashed border-brand/40" />
            <SectorTile sector={match.m.item.data.sector} size={40} />
          </div>
          <p className="tnum mt-2.5 text-center text-[12.5px] text-ink-2">{match.m.summary}</p>
        </div>
      ) : null,
    },
  ];

  return (
    <section className="bg-white py-12 sm:py-24">
      <div className="mx-auto max-w-[1180px] px-5">
        <motion.div {...reveal} className="max-w-[720px]">
          <h2 className="text-section">Thanh niên cập nhật, Đoàn – Hội đồng hành.</h2>
          <p className="mt-3 text-[17px] text-ink-2 sm:text-[19px]">Mỗi lần cập nhật và mỗi lượt hỗ trợ đều được lưu thành lịch sử, nên cán bộ biết mô hình nào đang đi lên và mô hình nào cần ghé thăm.</p>
        </motion.div>
        <motion.ol {...reveal} className="mt-12 grid gap-5 md:grid-cols-3">
          {steps.map((s) => (
            <li key={s.n} className="flex flex-col rounded-[28px] bg-canvas p-6 sm:p-7">
              <span className="tnum text-[15px] font-bold text-brand">{s.n}</span>
              <h3 className="mt-2 text-[22px] font-bold leading-tight tracking-tight">{s.title}</h3>
              <p className="mt-2 text-[15.5px] leading-relaxed text-ink-2">{s.text}</p>
              <div className="mt-auto pt-7">{s.visual}</div>
            </li>
          ))}
        </motion.ol>
      </div>
    </section>
  );
}
