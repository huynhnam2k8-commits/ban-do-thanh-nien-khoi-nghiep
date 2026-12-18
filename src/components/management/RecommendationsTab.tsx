import { Lightbulb, Quote } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useStartup } from '../../context/StartupContext';
import { clusterRecommendations, type ThemeCluster } from '../../utils/textClustering';

export function RecommendationsTab() {
  const { filtered, openRecord } = useStartup();
  const [clusters, setClusters] = useState<ThemeCluster[] | null>(null);

  useEffect(() => {
    let alive = true;
    clusterRecommendations(filtered).then((c) => alive && setClusters(c));
    return () => {
      alive = false;
    };
  }, [filtered]);

  if (!clusters) return <p className="py-10 text-center text-ink-2">Đang phân loại kiến nghị…</p>;
  const max = Math.max(1, ...clusters.map((c) => c.recordIds.length));

  return (
    <div>
      <p className="max-w-3xl text-[14px] text-ink-2">
        Quét toàn bộ phần “Kiến nghị” và “Khó khăn” viết tự do của {filtered.length} hồ sơ đang xem, gom theo 6 chủ đề bằng từ điển từ khóa tiếng Việt chạy ngay trên máy.
      </p>
      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {clusters.map((c, i) => (
          <article key={c.key} className="flex flex-col rounded-[24px] bg-white p-5 shadow-tile">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-[16px] font-semibold leading-snug tracking-tight">{c.label}</h3>
              {i === 0 && c.recordIds.length > 0 && <span className="shrink-0 rounded-full bg-coral-soft px-2.5 py-0.5 text-[12px] font-medium text-[#B91C1C]">Nóng nhất</span>}
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="tnum text-[32px] font-bold leading-none tracking-tight">{c.recordIds.length}</span>
              <span className="tnum text-[13px] text-ink-2">hồ sơ, {c.mentions} lượt nhắc</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/[0.06]">
              <div className="h-full rounded-full bg-brand transition-[width] duration-700" style={{ width: `${(c.recordIds.length / max) * 100}%` }} />
            </div>
            <ul className="mt-4 space-y-2.5">
              {c.quotes.slice(0, 3).map((q) => (
                <li key={q.recordId} className="rounded-[14px] bg-canvas px-3 py-2.5">
                  <p className="flex gap-2 text-[13.5px] leading-snug">
                    <Quote className="mt-0.5 size-3.5 shrink-0 text-ink-3" aria-hidden />
                    <span>{q.text}</span>
                  </p>
                  <button type="button" onClick={() => openRecord(q.recordId)} className="mt-1.5 text-[12px] font-medium text-brand">
                    {q.modelName} • {q.ward}
                  </button>
                </li>
              ))}
              {c.quotes.length === 0 && <li className="text-[13.5px] text-ink-3">Chưa có ý kiến nào thuộc chủ đề này.</li>}
            </ul>
            <div className="mt-auto pt-4">
              <p className="flex gap-2 rounded-[14px] bg-tint-green px-3 py-2.5 text-[13.5px] leading-snug text-[#14532D]">
                <Lightbulb className="mt-0.5 size-4 shrink-0" />
                <span><b>Gợi ý cho tổ chức Đoàn:</b> {c.action}</span>
              </p>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
