import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type Leaflet from 'leaflet';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { useStartup } from '../../context/StartupContext';
import { HEATMAP_MODES } from '../../data/constants';
import type { EnrichedRecord, HeatmapMode } from '../../types/startup';
import { computeKpis, earlyWarnings, sectorDistribution, topDifficulties, warningSummary } from '../../utils/analytics';
import { formatDate, formatMoneyShort, formatPercent } from '../../utils/format';
import { clusterDocsSync, toTextDocs } from '../../utils/textClustering';
import { HeatLayer, L, heatWeight, pinIcon, tileLayer, watchSize } from '../map/leaflet';
import { LogoMark } from '../ui/brand';
import { CountUp, EASE, HealthRing, SegmentedControl, cx } from '../ui/primitives';

const SLIDES = ['Bức tranh tổng thể & KPI', 'Bản đồ nhiệt TP. Cần Thơ', 'Kiến nghị nóng & Cảnh báo ưu tiên'];

function KeynoteHeatMap({ items, mode }: { items: EnrichedRecord[]; mode: HeatmapMode }) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const heat = useRef<HeatLayer | null>(null);
  const pins = useRef<Leaflet.LayerGroup | null>(null);
  useEffect(() => {
    const map = L.map(el.current!, { zoomControl: false, maxZoom: 19, attributionControl: true });
    map.attributionControl.setPrefix(false);
    tileLayer('light').addTo(map);
    pins.current = L.layerGroup().addTo(map);
    heat.current = new HeatLayer([]).addTo(map);
    mapRef.current = map;
    const pts = items.map((e) => [e.data.coordinates.lat, e.data.coordinates.lng] as [number, number]);
    if (pts.length) map.fitBounds(L.latLngBounds(pts).pad(0.12));
    else map.setView([10.0452, 105.7469], 10);
    const stop = watchSize(map, el.current!);
    return () => {
      stop();
      map.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const maxInv = Math.max(0, ...items.map((e) => e.data.investmentAmount));
    heat.current?.setPoints(items.map((e) => ({ lat: e.data.coordinates.lat, lng: e.data.coordinates.lng, w: heatWeight(e, mode, maxInv) })));
    pins.current?.clearLayers();
    items.forEach((e) => L.marker([e.data.coordinates.lat, e.data.coordinates.lng], { icon: pinIcon('#FFFFFF'), interactive: false }).addTo(pins.current!));
  }, [items, mode]);
  return <div ref={el} className="size-full" aria-label="Bản đồ nhiệt" />;
}

export function KeynoteOverlay() {
  const { keynote, setKeynote, filtered, visible, role } = useStartup();
  const [slide, setSlide] = useState(0);
  const [dir, setDir] = useState(1);
  const [heatMode, setHeatMode] = useState<HeatmapMode>('density');
  const items = filtered.length ? filtered : visible;
  const k = computeKpis(items, visible.length);
  const sectors = sectorDistribution(items);
  const themes = useMemo(() => clusterDocsSync(toTextDocs(items)).slice(0, 3), [items]);
  const warnings = role === 'manager' ? earlyWarnings(items).filter((e) => e.health.level === 'critical').slice(0, 5) : [];

  const go = (n: number) => {
    const next = (n + SLIDES.length) % SLIDES.length;
    setDir(n > slide ? 1 : -1);
    setSlide(next);
  };

  useEffect(() => {
    if (!keynote) return;
    setSlide(0);
    document.documentElement.requestFullscreen?.().catch(() => undefined);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setKeynote(false);
      if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); setSlide((s) => { setDir(1); return (s + 1) % SLIDES.length; }); }
      if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); setSlide((s) => { setDir(-1); return (s - 1 + SLIDES.length) % SLIDES.length; }); }
    };
    // trình duyệt dùng Esc để thoát toàn màn hình → thoát luôn chế độ trình chiếu
    const onFs = () => !document.fullscreenElement && setKeynote(false);
    window.addEventListener('keydown', onKey, true);
    const t = setTimeout(() => document.addEventListener('fullscreenchange', onFs), 600);
    return () => {
      clearTimeout(t);
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('fullscreenchange', onFs);
      if (document.fullscreenElement) document.exitFullscreen?.().catch(() => undefined);
    };
  }, [keynote, setKeynote]);

  const heatOptions = HEATMAP_MODES.filter((m) => role === 'manager' || m.key === 'density' || m.key === 'investment');

  return (
    <AnimatePresence>
      {keynote && (
        <motion.div className="no-print fixed inset-0 z-[90] flex flex-col bg-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="Chế độ trình chiếu">
          <header className="flex items-center gap-4 border-b border-hair px-6 py-4 sm:px-10">
            <LogoMark size={36} />
            <div className="min-w-0">
              <p className="truncate text-[20px] font-bold tracking-tight sm:text-[26px]">Bản đồ số Thanh niên khởi nghiệp Cần Thơ</p>
              <p className="text-[13px] text-ink-2">Báo cáo nhanh ngày {formatDate(new Date().toISOString())} • {items.length} mô hình • Dữ liệu minh họa</p>
            </div>
            <button type="button" aria-label="Thoát trình chiếu (Esc)" onClick={() => setKeynote(false)} className="ml-auto grid size-11 shrink-0 place-items-center rounded-full bg-black/[0.06] hover:bg-black/10">
              <X className="size-5" />
            </button>
          </header>

          <div className="relative min-h-0 flex-1 overflow-hidden">
            <AnimatePresence mode="wait" custom={dir} initial={false}>
              <motion.section
                key={slide}
                custom={dir}
                initial={{ opacity: 0, x: dir * 60 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: dir * -60 }}
                transition={{ duration: 0.45, ease: EASE }}
                className="absolute inset-0 flex flex-col px-6 pb-4 pt-6 sm:px-10"
              >
                <p className="text-[15px] font-semibold text-brand">{String(slide + 1).padStart(2, '0')} / 03</p>
                <h2 className="mt-1 text-[clamp(1.8rem,3.4vw,3.2rem)] font-bold leading-tight tracking-tight">{SLIDES[slide]}</h2>

                {slide === 0 && (
                  <div className="mt-6 grid min-h-0 flex-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
                    <div className="grid grid-cols-2 content-start gap-4 xl:grid-cols-3">
                      {[
                        ['Mô hình', <CountUp key="a" value={k.total} />, `${k.verified} đã xác minh`],
                        ['Tổng quy mô vốn', <CountUp key="b" value={k.investmentTotal} format={formatMoneyShort} />, `TB ${formatMoneyShort(k.investmentAvg)}`],
                        ['Việc làm', <CountUp key="c" value={k.employees} />, `${formatPercent(k.employees ? k.youthEmployees / k.employees : 0)} thanh niên`],
                        ['Đã vay NHCSXH', <CountUp key="d" value={k.borrowedCount} />, formatMoneyShort(k.borrowedAmount)],
                        ['Dự kiến vay', <CountUp key="e" value={k.plannedCount} />, formatMoneyShort(k.plannedAmount)],
                        ['Sức khỏe TB', <span key="f"><CountUp value={k.healthAvg} />/100</span>, `${k.critical} cảnh báo đỏ`],
                      ].map(([label, value, sub]) => (
                        <div key={label as string} className="rounded-[28px] bg-canvas p-6">
                          <p className="text-[15px] text-ink-2">{label}</p>
                          <p className="tnum mt-2 whitespace-nowrap text-[clamp(2rem,3.3vw,3.4rem)] font-bold leading-none tracking-tight">{value}</p>
                          <p className="tnum mt-2 text-[14px] text-ink-2">{sub}</p>
                        </div>
                      ))}
                    </div>
                    <div className="flex min-h-[260px] flex-col rounded-[28px] bg-canvas p-6">
                      <p className="text-[15px] text-ink-2">Cơ cấu lĩnh vực</p>
                      <div className="relative min-h-0 flex-1">
                        <ResponsiveContainer>
                          <PieChart>
                            <Pie data={sectors} dataKey="count" nameKey="short" innerRadius="58%" outerRadius="88%" paddingAngle={2} cornerRadius={6} stroke="none">
                              {sectors.map((s) => <Cell key={s.sector} fill={s.color} />)}
                            </Pie>
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-[13.5px]">
                        {sectors.map((s) => (
                          <li key={s.sector} className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: s.color }} />{s.short} <span className="tnum text-ink-3">{s.count}</span></li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {slide === 1 && (
                  <div className="mt-5 flex min-h-0 flex-1 flex-col">
                    <SegmentedControl<HeatmapMode> ariaLabel="Chế độ bản đồ nhiệt" value={heatMode} onChange={setHeatMode} options={heatOptions.map((m) => ({ value: m.key, label: m.label }))} className="self-start" />
                    <div className="mt-4 min-h-[300px] flex-1 overflow-hidden rounded-[28px] ring-1 ring-black/5">
                      <KeynoteHeatMap items={items} mode={heatMode} />
                    </div>
                  </div>
                )}

                {slide === 2 && (
                  <div className="mt-6 grid min-h-0 flex-1 gap-6 overflow-y-auto lg:grid-cols-2">
                    <div className="space-y-4">
                      {themes.map((t, i) => (
                        <div key={t.key} className="rounded-[28px] bg-canvas p-6">
                          <div className="flex items-baseline justify-between gap-4">
                            <p className="text-[clamp(1.1rem,1.8vw,1.5rem)] font-semibold tracking-tight">{i + 1}. {t.label}</p>
                            <p className="tnum shrink-0 text-[28px] font-bold">{t.recordIds.length}<span className="text-[15px] font-medium text-ink-3"> hồ sơ</span></p>
                          </div>
                          <p className="mt-2 text-[15px] text-ink-2">{t.action}</p>
                        </div>
                      ))}
                    </div>
                    <div className="rounded-[28px] bg-canvas p-6">
                      {warnings.length ? (
                        <>
                          <p className="text-[15px] font-semibold text-coral">Mô hình cảnh báo đỏ cần ưu tiên</p>
                          <ul className="mt-4 space-y-4">
                            {warnings.map((e) => (
                              <li key={e.record.id} className="flex items-center gap-4">
                                <HealthRing score={e.health.score} level={e.health.level} size={58} stroke={6} />
                                <div className="min-w-0">
                                  <p className="truncate text-[18px] font-semibold">{e.data.modelName}</p>
                                  <p className="text-[14px] text-[#B91C1C]">{warningSummary(e)}</p>
                                </div>
                              </li>
                            ))}
                          </ul>
                        </>
                      ) : (
                        <>
                          <p className="text-[15px] font-semibold">Khó khăn phổ biến</p>
                          <ul className="mt-4 space-y-3">
                            {topDifficulties(items, 5).map((d) => (
                              <li key={d.tag} className="flex justify-between gap-3 text-[18px]"><span>{d.tag}</span><span className="tnum font-semibold">{d.count}</span></li>
                            ))}
                          </ul>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </motion.section>
            </AnimatePresence>
          </div>

          <footer className="flex items-center justify-between gap-4 px-6 pb-5 sm:px-10">
            <div className="flex gap-2" role="tablist" aria-label="Chọn slide">
              {SLIDES.map((s, i) => (
                <button key={s} type="button" role="tab" aria-selected={i === slide} aria-label={s} onClick={() => go(i)} className={cx('h-2 rounded-full transition-all', i === slide ? 'w-8 bg-ink' : 'w-2 bg-black/20')} />
              ))}
            </div>
            <p className="hidden text-[13px] text-ink-3 sm:block">← → để chuyển slide, Esc để thoát</p>
            <div className="flex gap-2">
              <button type="button" aria-label="Slide trước" onClick={() => go(slide - 1)} className="grid size-11 place-items-center rounded-full bg-black/[0.06] hover:bg-black/10"><ChevronLeft className="size-5" /></button>
              <button type="button" aria-label="Slide sau" onClick={() => go(slide + 1)} className="grid size-11 place-items-center rounded-full bg-ink text-white hover:bg-black"><ChevronRight className="size-5" /></button>
            </div>
          </footer>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
