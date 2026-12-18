import { motion } from 'framer-motion';
import { ChevronRight, MapPinned } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type Leaflet from 'leaflet';
import { useStartup } from '../../context/StartupContext';
import { SECTOR_COLORS } from '../../data/constants';
import { CITY_BOUNDS } from '../../data/wards';
import { computeKpis } from '../../utils/analytics';
import { formatMoneyShort } from '../../utils/format';
import { L, pinIcon, tileLayer, watchSize } from '../map/leaflet';
import { CountUp, EASE, PillButton } from '../ui/primitives';

/** Bản đồ mini TP. Cần Thơ trong hero: chỉ xem, ghim rơi xuống lần lượt. */
function HeroMapPreview() {
  const { visible } = useStartup();
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const layer = useRef<Leaflet.LayerGroup | null>(null);

  useEffect(() => {
    const map = L.map(el.current!, {
      zoomControl: false,
      dragging: false,
      scrollWheelZoom: false,
      doubleClickZoom: false,
      touchZoom: false,
      boxZoom: false,
      keyboard: false,
      attributionControl: true,
      zoomSnap: 0.25,
    });
    map.attributionControl.setPrefix(false);
    tileLayer('light').addTo(map);
    map.fitBounds(L.latLngBounds(CITY_BOUNDS), { padding: [10, 10] });
    layer.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    const stop = watchSize(map, el.current!);
    return () => {
      stop();
      map.remove();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const g = layer.current;
    if (!map || !g) return;
    g.clearLayers();
    visible.forEach((e, i) => {
      L.marker([e.data.coordinates.lat, e.data.coordinates.lng], { icon: pinIcon(SECTOR_COLORS[e.data.sector], { drop: 500 + i * 70 }), interactive: false, keyboard: false }).addTo(g);
    });
    if (visible.length) {
      const b = L.latLngBounds(visible.map((e) => [e.data.coordinates.lat, e.data.coordinates.lng] as [number, number]));
      map.fitBounds(b.pad(0.18), { animate: false });
    }
  }, [visible]);

  return <div ref={el} className="absolute inset-0" aria-hidden />;
}

function StatChip({ label, value, sub, className, delay }: { label: string; value: React.ReactNode; sub?: React.ReactNode; className: string; delay: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.8, delay, ease: EASE }}
      className={`absolute z-[500] ${className}`}
    >
      <div className="glass float-y rounded-[20px] px-4 py-3 shadow-lift sm:px-5 sm:py-3.5" style={{ animationDelay: `${delay * 2}s` }}>
        <p className="text-[11.5px] font-medium text-ink-2 sm:text-[12.5px]">{label}</p>
        <p className="tnum text-[22px] font-bold leading-tight tracking-tight sm:text-[28px]">{value}</p>
        {sub && <p className="tnum text-[11.5px] text-ink-2 sm:text-[12.5px]">{sub}</p>}
      </div>
    </motion.div>
  );
}

export function HeroSection() {
  const { visible, setView } = useStartup();
  const k = computeKpis(visible, visible.length);

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-white via-white to-tint-blue">
      <div className="mx-auto max-w-[1180px] px-5 pb-16 pt-14 text-center sm:pb-24 sm:pt-20">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }}>
          <span className="inline-flex items-center gap-2 rounded-full border border-hair bg-white/80 px-3.5 py-1.5 text-[13px] font-medium text-ink-2 shadow-tile">
            <span className="blink-dot size-2 rounded-full bg-green" />
            TP. Cần Thơ • Nền tảng Dữ liệu & Bản đồ số
          </span>
          <h1 className="text-hero mx-auto mt-6 max-w-[15ch] text-balance">
            Bản đồ số Thanh niên <span className="grad-text">khởi nghiệp Cần Thơ.</span>
          </h1>
          <p className="mx-auto mt-5 max-w-[620px] text-pretty text-[18px] leading-relaxed text-ink-2 sm:text-[21px]">
            Định vị từng mô hình sáng tạo, cảnh báo sớm điểm nghẽn và kết nối nguồn lực hỗ trợ tức thì cho tuổi trẻ Tây Đô.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <PillButton size="lg" icon={<MapPinned className="size-5" />} onClick={() => setView('map')}>
              Khám phá Bản đồ số
            </PillButton>
            <PillButton size="lg" variant="secondary" onClick={() => setView('portal')}>
              Khai báo / Cập nhật mô hình <ChevronRight className="size-4" />
            </PillButton>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.25, ease: EASE }}
          className="relative isolate mx-auto mt-14 aspect-[4/5] w-full overflow-hidden rounded-[32px] bg-[#EEF1F4] shadow-lift ring-1 ring-black/5 sm:aspect-[16/9]"
        >
          <HeroMapPreview />
          <StatChip className="left-3 top-3 sm:left-6 sm:top-6" delay={0.7} label="Tổng mô hình" value={<CountUp value={k.total} />} sub={`${k.verified} đã xác minh`} />
          <StatChip className="right-3 top-[38%] sm:right-6" delay={0.9} label="Tổng quy mô vốn" value={<CountUp value={k.investmentTotal} format={formatMoneyShort} />} sub={`TB ${formatMoneyShort(k.investmentAvg)} mỗi mô hình`} />
          <StatChip
            className="bottom-3 left-3 sm:bottom-6 sm:left-6"
            delay={1.1}
            label="Hồ sơ khỏe mạnh / Cần lưu ý"
            value={
              <span>
                <span className="text-green"><CountUp value={k.healthy} /></span>
                <span className="text-ink-3"> / </span>
                <span className="text-[#D97706]"><CountUp value={k.watch + k.critical} /></span>
              </span>
            }
            sub={`${k.critical} mô hình cảnh báo đỏ`}
          />
          <button
            type="button"
            onClick={() => setView('map')}
            className="glass absolute bottom-3 right-3 z-[500] inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-[14px] font-medium shadow-lift sm:bottom-6 sm:right-6"
          >
            Mở bản đồ đầy đủ <ChevronRight className="size-4" />
          </button>
        </motion.div>
      </div>
    </section>
  );
}
