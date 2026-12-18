import { AnimatePresence, motion } from 'framer-motion';
import { Expand, Flame, Layers, LocateFixed, Minus, Plus, Radar, Search, SlidersHorizontal, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type Leaflet from 'leaflet';
import { useStartup } from '../../context/StartupContext';
import { HEATMAP_MODES } from '../../data/constants';
import { CITY_BOUNDS, CITY_CENTER } from '../../data/wards';
import type { HeatmapMode, LatLng, PinColorMode } from '../../types/startup';
import { radiusInsight } from '../../utils/analytics';
import { getCurrentPosition, useIsMobile } from '../ui/hooks';
import { SPRING, cx } from '../ui/primitives';
import { FloatingFilterBar, activeFilterCount } from './FloatingFilterBar';
import { BASE_LAYERS, HeatLayer, L, clusterGroup, heatWeight, meIcon, pinColor, pinIcon, tileLayer, watchSize, type BaseLayerKey } from './leaflet';
import { PinCard } from './PinPopover';
import { RadiusInsightPanel, type RadiusKm } from './RadiusInsightPanel';

const CARD_W = 320; // khớp sm:w-[320px] của PinCard

export function StartupMapView() {
  const { filtered, visible, role, mapFocus, byId, canSee, myLocation, setMyLocation, toast, resetFilters, setFilters, filters } = useStartup();
  const isMobile = useIsMobile();
  const wrapRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const baseRef = useRef<Leaflet.Layer | null>(null);
  const clusterRef = useRef<Leaflet.MarkerClusterGroup | null>(null);
  const markers = useRef(new Map<string, Leaflet.Marker>());
  const heatRef = useRef<HeatLayer | null>(null);
  const circleRef = useRef<Leaflet.Circle | null>(null);
  const meRef = useRef<Leaflet.Marker | null>(null);
  const selectedRef = useRef<string | null>(null);
  const pendingFocus = useRef<string | null>(null);
  const fitted = useRef(false);

  const [base, setBase] = useState<BaseLayerKey>('light');
  const [colorMode, setColorMode] = useState<PinColorMode>('status');
  const [heatMode, setHeatMode] = useState<HeatmapMode | null>(null);
  const [layersOpen, setLayersOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [cardPt, setCardPt] = useState<{ x: number; y: number } | null>(null);
  const [radius, setRadius] = useState<{ center: LatLng; centerId?: string; km: RadiusKm } | null>(null);
  const [picking, setPicking] = useState(false);
  const [panelOpen, setPanelOpen] = useState(() => window.innerWidth >= 768);
  const [locating, setLocating] = useState(false);

  // Chế độ công khai không dùng màu/heatmap theo sức khỏe, khoản vay
  useEffect(() => {
    if (role !== 'public') return;
    if (colorMode === 'health') setColorMode('status');
    if (heatMode === 'risk' || heatMode === 'loanDemand') setHeatMode('density');
  }, [role, colorMode, heatMode]);

  const leftPad = !isMobile && panelOpen ? 380 : 40;

  const fitVisible = useCallback(
    (animate = true) => {
      const map = mapRef.current;
      if (!map) return;
      const pts = (filtered.length ? filtered : visible).map((e) => [e.data.coordinates.lat, e.data.coordinates.lng] as [number, number]);
      const bounds = pts.length ? L.latLngBounds(pts) : L.latLngBounds(CITY_BOUNDS);
      map.flyToBounds(bounds, { paddingTopLeft: [leftPad, 60], paddingBottomRight: [70, isMobile ? 120 : 40], maxZoom: 13, duration: animate ? 0.9 : 0, animate });
    },
    [filtered, visible, leftPad, isMobile],
  );

  /* Khởi tạo bản đồ một lần */
  useEffect(() => {
    const el = wrapRef.current!;
    const map = L.map(el, { zoomControl: false, minZoom: 8, maxZoom: 19, maxBounds: L.latLngBounds([8.3, 104.3], [11.3, 107.5]) }).setView([CITY_CENTER.lat, CITY_CENTER.lng], 11);
    map.attributionControl.setPrefix(false);
    mapRef.current = map;
    fitted.current = false; // bản đồ mới (kể cả khi StrictMode dựng lại) thì phải căn khung lại
    clusterRef.current = clusterGroup().addTo(map);
    map.on('click', () => setSelectedId(null));
    const stop = watchSize(map, el);
    const markerMap = markers.current;
    return () => {
      stop();
      map.remove();
      mapRef.current = null;
      markerMap.clear();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    baseRef.current?.remove();
    baseRef.current = tileLayer(base).addTo(map);
  }, [base]);

  const focusRecord = useCallback((id: string) => {
    const map = mapRef.current;
    const marker = markers.current.get(id);
    if (!map || !marker) return;
    const ll = marker.getLatLng();
    setSelectedId(id);
    map.flyTo(ll, Math.max(map.getZoom(), 15), { duration: 0.9 });
    map.once('moveend', () => {
      const cluster = clusterRef.current;
      if (cluster && cluster.getVisibleParent(marker) !== marker) cluster.zoomToShowLayer(marker, () => setSelectedId(id));
    });
  }, []);

  /* Ghim + cụm, dựng lại khi bộ lọc hoặc kiểu tô màu đổi */
  useEffect(() => {
    const cluster = clusterRef.current;
    if (!cluster) return;
    cluster.clearLayers();
    markers.current.clear();
    const list = filtered.map((e, i) => {
      const alert = canSee(e) && e.health.level === 'critical';
      const m = L.marker([e.data.coordinates.lat, e.data.coordinates.lng], {
        icon: pinIcon(pinColor(e, colorMode), { selected: selectedRef.current === e.record.id, alert, drop: fitted.current ? undefined : 120 + i * 45 }),
        title: e.data.modelName,
        riseOnHover: true,
      });
      m.on('click', (ev) => {
        L.DomEvent.stopPropagation(ev);
        setSelectedId(e.record.id);
      });
      markers.current.set(e.record.id, m);
      return m;
    });
    cluster.addLayers(list);
    if (!fitted.current && filtered.length) {
      fitVisible(false);
      fitted.current = true;
    }
    if (pendingFocus.current && markers.current.has(pendingFocus.current)) {
      const id = pendingFocus.current;
      pendingFocus.current = null;
      setTimeout(() => focusRecord(id), 60);
    }
    if (selectedRef.current && !markers.current.has(selectedRef.current)) setSelectedId(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered, colorMode, role]);

  /* Đổi icon ghim được chọn + vị trí thẻ Tầng 1 bám theo ghim */
  useEffect(() => {
    const restyle = (id: string | null, sel: boolean) => {
      const m = id ? markers.current.get(id) : undefined;
      const e = id ? byId.get(id) : undefined;
      if (m && e) m.setIcon(pinIcon(pinColor(e, colorMode), { selected: sel, alert: canSee(e) && e.health.level === 'critical' }));
    };
    restyle(selectedRef.current, false);
    restyle(selectedId, true);
    selectedRef.current = selectedId;

    const map = mapRef.current;
    const e = selectedId ? byId.get(selectedId) : undefined;
    if (!map || !e) {
      setCardPt(null);
      return;
    }
    const ll = L.latLng(e.data.coordinates.lat, e.data.coordinates.lng);
    const upd = () => {
      const p = map.latLngToContainerPoint(ll);
      setCardPt({ x: p.x, y: p.y });
    };
    const hide = () => setCardPt(null);
    if (!isMobile) map.panInside(ll, { paddingTopLeft: [leftPad + CARD_W / 2, 330], paddingBottomRight: [CARD_W / 2 + 70, 40] });
    upd();
    map.on('move', upd);
    map.on('zoomstart', hide);
    map.on('zoomend', upd);
    return () => {
      map.off('move', upd);
      map.off('zoomstart', hide);
      map.off('zoomend', upd);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, byId]);

  /* Bay tới hồ sơ khi được yêu cầu từ màn hình khác */
  useEffect(() => {
    if (!mapFocus) return;
    const e = byId.get(mapFocus.id);
    if (!e || !visible.some((v) => v.record.id === e.record.id)) {
      toast('Hồ sơ này chưa được xác minh để hiển thị công khai', 'warning');
      return;
    }
    if (!markers.current.has(e.record.id)) {
      pendingFocus.current = e.record.id;
      resetFilters();
      setFilters({ searchQuery: '' });
      return;
    }
    setTimeout(() => focusRecord(e.record.id), 120);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapFocus]);

  /* Bản đồ nhiệt */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!heatMode) {
      heatRef.current?.remove();
      heatRef.current = null;
      return;
    }
    const maxInv = Math.max(0, ...filtered.map((e) => e.data.investmentAmount));
    const pts = filtered.map((e) => ({ lat: e.data.coordinates.lat, lng: e.data.coordinates.lng, w: heatWeight(e, heatMode, maxInv) }));
    if (heatRef.current) heatRef.current.setPoints(pts);
    else heatRef.current = new HeatLayer(pts).addTo(map);
  }, [heatMode, filtered]);

  /* Vòng tròn bán kính */
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    circleRef.current?.remove();
    circleRef.current = null;
    if (!radius) return;
    circleRef.current = L.circle([radius.center.lat, radius.center.lng], { radius: radius.km * 1000, color: '#0071E3', weight: 1.5, dashArray: '6 6', fillColor: '#0071E3', fillOpacity: 0.07, interactive: false }).addTo(map);
    map.flyToBounds(circleRef.current.getBounds(), { paddingTopLeft: [leftPad, 40], paddingBottomRight: [70, 230], duration: 0.8 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [radius]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !picking) return;
    const el = map.getContainer();
    el.style.cursor = 'crosshair';
    const onClick = (ev: Leaflet.LeafletMouseEvent) => {
      setRadius({ center: { lat: ev.latlng.lat, lng: ev.latlng.lng }, km: 5 });
      setPicking(false);
    };
    map.once('click', onClick);
    return () => {
      el.style.cursor = '';
      map.off('click', onClick);
    };
  }, [picking]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    meRef.current?.remove();
    meRef.current = myLocation ? L.marker([myLocation.lat, myLocation.lng], { icon: meIcon(), interactive: false, zIndexOffset: 1000 }).addTo(map) : null;
  }, [myLocation]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setSelectedId(null);
      setPicking(false);
      setLayersOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const locate = async () => {
    setLocating(true);
    try {
      const p = await getCurrentPosition();
      setMyLocation(p);
      mapRef.current?.flyTo([p.lat, p.lng], 13, { duration: 0.9 });
      toast('Đã xác định vị trí của bạn. Có thể lọc mô hình gần tôi ở bảng bên trái.');
    } catch (err) {
      toast((err as Error).message, 'warning');
    } finally {
      setLocating(false);
    }
  };

  const insight = useMemo(() => {
    if (!radius) return null;
    const center = radius.centerId ? byId.get(radius.centerId) : undefined;
    return { center, data: radiusInsight(radius.center, visible, radius.km, center) };
  }, [radius, visible, byId]);

  const selected = selectedId ? byId.get(selectedId) : undefined;
  const pick = (id: string) => {
    if (isMobile) setPanelOpen(false);
    focusRecord(id);
  };
  const startRadiusFor = (id: string) => {
    const e = byId.get(id);
    if (!e) return;
    setSelectedId(null);
    setRadius({ center: e.data.coordinates, centerId: id, km: 5 });
  };
  const heatOptions = HEATMAP_MODES.filter((m) => role !== 'public' || m.key === 'density' || m.key === 'investment');
  const width = wrapRef.current?.clientWidth ?? 1200;
  const nFilters = activeFilterCount(filters) + (filters.searchQuery ? 1 : 0);

  const toolBtn = 'grid size-10 place-items-center transition-colors hover:bg-black/[0.05] disabled:opacity-50';

  return (
    <div className="relative isolate h-[calc(100dvh-52px)] w-full overflow-hidden bg-[#EEF1F4]">
      <div ref={wrapRef} className="absolute inset-0 z-0" role="application" aria-label="Bản đồ số mô hình khởi nghiệp TP. Cần Thơ" />

      {/* Bảng lọc nổi */}
      <AnimatePresence initial={false}>
        {panelOpen ? (
          <motion.aside
            key="panel"
            initial={{ opacity: 0, x: isMobile ? 0 : -24, y: isMobile ? -16 : 0 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: isMobile ? 0 : -24, y: isMobile ? -16 : 0 }}
            transition={SPRING}
            className={cx('glass absolute z-[500] overflow-hidden rounded-[24px] shadow-lift', isMobile ? 'inset-x-2 top-2 h-[64%]' : 'bottom-3 left-3 top-3 w-[340px]')}
          >
            <FloatingFilterBar colorMode={colorMode} setColorMode={setColorMode} onPick={pick} onCollapse={() => setPanelOpen(false)} selectedId={selectedId} />
          </motion.aside>
        ) : (
          <motion.button
            key="open"
            type="button"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPanelOpen(true)}
            className="glass absolute left-3 top-3 z-[500] flex h-11 items-center gap-2 rounded-full pl-3.5 pr-4 text-[14px] font-medium shadow-lift"
          >
            {isMobile ? <Search className="size-4" /> : <SlidersHorizontal className="size-4" />}
            <span>Tìm & lọc</span>
            <span className="tnum rounded-full bg-black/[0.06] px-2 text-[12px] text-ink-2">{filtered.length}</span>
            {nFilters > 0 && <span className="tnum rounded-full bg-brand px-1.5 text-[11px] leading-[18px] text-white">{nFilters}</span>}
          </motion.button>
        )}
      </AnimatePresence>

      {/* Cụm nút công cụ góc phải */}
      <div className={cx('absolute right-3 top-3 z-[510] flex flex-col items-end gap-2', isMobile && panelOpen && 'hidden')}>
        <div className="glass flex flex-col overflow-hidden rounded-[18px] shadow-lift">
          <button type="button" className={toolBtn} aria-label="Phóng to" title="Phóng to" onClick={() => mapRef.current?.zoomIn()}><Plus className="size-[18px]" /></button>
          <span className="mx-2 h-px bg-hair" />
          <button type="button" className={toolBtn} aria-label="Thu nhỏ" title="Thu nhỏ" onClick={() => mapRef.current?.zoomOut()}><Minus className="size-[18px]" /></button>
        </div>
        <div className="glass flex flex-col overflow-hidden rounded-[18px] shadow-lift">
          <button type="button" className={toolBtn} aria-label="Khôi phục toàn Cần Thơ" title="Khôi phục toàn Cần Thơ" onClick={() => fitVisible()}><Expand className="size-[18px]" /></button>
          <span className="mx-2 h-px bg-hair" />
          <button type="button" className={cx(toolBtn, myLocation && 'text-brand')} aria-label="Vị trí của tôi" title="Vị trí của tôi" onClick={locate} disabled={locating}>
            <LocateFixed className={cx('size-[18px]', locating && 'animate-pulse')} />
          </button>
          <span className="mx-2 h-px bg-hair" />
          <button type="button" className={cx(toolBtn, (layersOpen || heatMode) && 'text-brand')} aria-label="Lớp bản đồ và heatmap" title="Lớp bản đồ & bản đồ nhiệt" aria-expanded={layersOpen} onClick={() => setLayersOpen((o) => !o)}>
            <Layers className="size-[18px]" />
          </button>
          <span className="mx-2 h-px bg-hair" />
          <button
            type="button"
            className={cx(toolBtn, (picking || radius) && 'text-brand')}
            aria-label="Phân tích bán kính"
            title="Phân tích bán kính"
            onClick={() => {
              if (radius) return setRadius(null);
              setSelectedId(null);
              setPicking(true);
              toast('Chạm lên bản đồ để chọn tâm phân tích', 'info');
            }}
          >
            <Radar className="size-[18px]" />
          </button>
        </div>

        <AnimatePresence>
          {layersOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.97 }}
              transition={SPRING}
              className="glass w-[264px] origin-top-right rounded-[20px] p-3 shadow-lift"
            >
              <p className="mb-1 px-1 text-[12px] text-ink-3">Lớp nền</p>
              <div className="space-y-1">
                {(Object.keys(BASE_LAYERS) as BaseLayerKey[]).map((k) => (
                  <button key={k} type="button" aria-pressed={base === k} onClick={() => setBase(k)} className={cx('flex w-full items-center gap-2 rounded-[12px] px-2.5 py-2 text-left text-[13.5px] transition-colors', base === k ? 'bg-brand-soft font-medium text-brand-deep' : 'hover:bg-white/80')}>
                    <span className={cx('size-2 rounded-full', base === k ? 'bg-brand' : 'bg-black/20')} />
                    {BASE_LAYERS[k].label}
                  </button>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between px-1">
                <p className="flex items-center gap-1.5 text-[13.5px] font-medium"><Flame className="size-4 text-[#F97316]" /> Bản đồ nhiệt</p>
                <button
                  type="button"
                  role="switch"
                  aria-checked={!!heatMode}
                  aria-label="Bật tắt bản đồ nhiệt"
                  onClick={() => setHeatMode(heatMode ? null : 'density')}
                  className={cx('relative h-[26px] w-[44px] rounded-full transition-colors', heatMode ? 'bg-green' : 'bg-black/15')}
                >
                  <span className={cx('absolute top-[3px] size-5 rounded-full bg-white shadow transition-[left]', heatMode ? 'left-[21px]' : 'left-[3px]')} />
                </button>
              </div>
              <div className="mt-2 space-y-1">
                {heatOptions.map((m) => (
                  <button key={m.key} type="button" onClick={() => setHeatMode(m.key)} className={cx('flex w-full items-center gap-2 rounded-[12px] px-2.5 py-2 text-left text-[13.5px] transition-colors', heatMode === m.key ? 'bg-brand-soft font-medium text-brand-deep' : 'hover:bg-white/80')}>
                    <span className={cx('size-2 rounded-full', heatMode === m.key ? 'bg-brand' : 'bg-black/20')} />
                    {m.label}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Chú giải heatmap */}
      {heatMode && !isMobile && !picking && (
        <div className="glass absolute top-3 z-[500] flex -translate-x-1/2 items-center gap-3 rounded-full px-4 py-2 text-[12.5px] shadow-lift" style={{ left: `calc(50% + ${(leftPad - 40) / 2}px)` }}>
          <span className="font-medium">{HEATMAP_MODES.find((m) => m.key === heatMode)?.label}</span>
          <span className="text-ink-3">Thấp</span>
          <span className="h-2 w-28 rounded-full" style={{ background: 'linear-gradient(90deg,#2DD4BF,#A3E635,#FACC15,#FB923C,#EF4444)' }} />
          <span className="text-ink-3">Cao</span>
        </div>
      )}

      {picking && (
        <div className="glass absolute left-1/2 top-3 z-[520] flex -translate-x-1/2 items-center gap-2 rounded-full px-4 py-2 text-[13.5px] shadow-lift">
          <Radar className="size-4 text-brand" /> Chạm lên bản đồ để chọn tâm
          <button type="button" aria-label="Hủy" onClick={() => setPicking(false)} className="ml-1 grid size-6 place-items-center rounded-full bg-black/5"><X className="size-3.5" /></button>
        </div>
      )}

      {/* Thẻ Tầng 1 */}
      <AnimatePresence>
        {selected && (isMobile || cardPt) && (
          <motion.div
            key={selected.record.id}
            initial={{ opacity: 0, y: isMobile ? 30 : 8, scale: isMobile ? 1 : 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: isMobile ? 30 : 8, scale: 0.96 }}
            transition={SPRING}
            className={cx('z-[530]', isMobile ? 'absolute inset-x-2 bottom-[calc(88px+env(safe-area-inset-bottom))]' : 'absolute')}
            style={isMobile || !cardPt ? undefined : { left: Math.min(Math.max(cardPt.x, CARD_W / 2 + 12), width - CARD_W / 2 - 12), top: cardPt.y }}
            transformTemplate={
              isMobile || !cardPt
                ? undefined
                : (_v, generated) => `${cardPt.y < 330 ? 'translate(-50%, 22px)' : 'translate(-50%, calc(-100% - 22px))'} ${generated === 'none' ? '' : generated}`
            }
          >
            <PinCard e={selected} onClose={() => setSelectedId(null)} onRadius={() => startRadiusFor(selected.record.id)} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Phân tích bán kính */}
      <AnimatePresence>
        {radius && insight && (
          <div className={cx('pointer-events-none absolute inset-x-0 z-[520] flex justify-center px-3', isMobile ? 'bottom-[calc(88px+env(safe-area-inset-bottom))]' : 'bottom-6')} style={isMobile ? undefined : { paddingLeft: leftPad }}>
            <RadiusInsightPanel km={radius.km} setKm={(km) => setRadius({ ...radius, km })} insight={insight.data} center={insight.center} onClose={() => setRadius(null)} />
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
