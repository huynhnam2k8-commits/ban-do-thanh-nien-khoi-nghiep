import { ArrowDown, ArrowUp, ExternalLink, GripVertical, Navigation, Route, Sparkles, Trash, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type Leaflet from 'leaflet';
import { MAX_ROUTE, useStartup } from '../../context/StartupContext';
import { CITY_CENTER } from '../../data/wards';
import type { LatLng } from '../../types/startup';
import { earlyWarnings } from '../../utils/analytics';
import { formatKm } from '../../utils/format';
import { googleMapsRouteUrl, haversineKm, nearestNeighborOrder, routeDistanceKm } from '../../utils/geo';
import { L, numberIcon, tileLayer, watchSize } from '../map/leaflet';
import { getCurrentPosition } from '../ui/hooks';
import { EmptyState, PillButton, SegmentedControl, cx } from '../ui/primitives';

function RouteMiniMap({ start, stops }: { start: LatLng; stops: { id: string; coordinates: LatLng }[] }) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const layer = useRef<Leaflet.LayerGroup | null>(null);
  useEffect(() => {
    const map = L.map(el.current!, { zoomControl: true, maxZoom: 19, scrollWheelZoom: false }).setView([start.lat, start.lng], 11);
    map.attributionControl.setPrefix(false);
    tileLayer('light').addTo(map);
    layer.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    const stop = watchSize(map, el.current!);
    return () => {
      stop();
      map.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const map = mapRef.current;
    const g = layer.current;
    if (!map || !g) return;
    g.clearLayers();
    const pts: [number, number][] = [[start.lat, start.lng], ...stops.map((s) => [s.coordinates.lat, s.coordinates.lng] as [number, number])];
    L.marker(pts[0], { icon: numberIcon('★', true), title: 'Điểm xuất phát' }).addTo(g);
    stops.forEach((s, i) => L.marker([s.coordinates.lat, s.coordinates.lng], { icon: numberIcon(i + 1) }).addTo(g));
    if (stops.length) L.polyline(pts, { color: '#0071E3', weight: 3, dashArray: '8 8', opacity: 0.85 }).addTo(g);
    map.fitBounds(L.latLngBounds(pts).pad(0.15), { maxZoom: 14 });
  }, [start, stops]);
  return <div ref={el} className="h-[340px] w-full overflow-hidden rounded-[22px] lg:h-full lg:min-h-[460px]" role="img" aria-label="Bản đồ lộ trình thực địa" />;
}

export function FieldRouteTab() {
  const { state, byId, dispatch, removeFromRoute, addToRoute, openRecord, toast, all } = useStartup();
  const [startMode, setStartMode] = useState<'center' | 'gps'>('center');
  const [gps, setGps] = useState<LatLng | null>(null);
  const dragFrom = useRef<number | null>(null);
  const start = startMode === 'gps' && gps ? gps : CITY_CENTER;
  const stops = useMemo(() => state.routeIds.map((id) => byId.get(id)).filter((e): e is NonNullable<typeof e> => !!e), [state.routeIds, byId]);
  const stopPts = useMemo(() => stops.map((e) => ({ id: e.record.id, coordinates: e.data.coordinates })), [stops]);
  const total = routeDistanceKm(start, stopPts.map((s) => s.coordinates));
  const suggestions = earlyWarnings(all).filter((e) => !state.routeIds.includes(e.record.id)).slice(0, 4);

  const setOrder = (ids: string[]) => dispatch({ type: 'setRoute', ids });
  const move = (from: number, to: number) => {
    if (to < 0 || to >= state.routeIds.length) return;
    const ids = [...state.routeIds];
    const [x] = ids.splice(from, 1);
    ids.splice(to, 0, x);
    setOrder(ids);
  };
  const optimize = () => {
    const before = total;
    const ordered = nearestNeighborOrder(start, stopPts);
    setOrder(ordered.map((s) => s.id));
    const after = routeDistanceKm(start, ordered.map((s) => s.coordinates));
    toast(after < before - 0.05 ? `Đã tối ưu: rút từ ${formatKm(before)} còn ${formatKm(after)}` : 'Thứ tự hiện tại đã là ngắn nhất theo láng giềng gần nhất');
  };
  const pickGps = async () => {
    try {
      setGps(await getCurrentPosition());
      setStartMode('gps');
    } catch (err) {
      setStartMode('center');
      toast(`${(err as Error).message} Đang dùng Trung tâm TP. Cần Thơ.`, 'warning');
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,420px)_1fr]">
      <div className="space-y-4">
        <div className="rounded-[22px] bg-white p-4 shadow-tile">
          <p className="mb-2 text-[13px] font-medium text-ink-2">Điểm xuất phát</p>
          <SegmentedControl<'center' | 'gps'>
            ariaLabel="Điểm xuất phát"
            full
            value={startMode}
            onChange={(v) => (v === 'gps' ? pickGps() : setStartMode('center'))}
            options={[{ value: 'center', label: 'Trung tâm TP. Cần Thơ' }, { value: 'gps', label: 'Vị trí hiện tại' }]}
          />
        </div>

        <div className="rounded-[22px] bg-white shadow-tile">
          <div className="flex items-center justify-between border-b border-hair px-4 py-3">
            <p className="text-[15px] font-semibold">Khay lộ trình <span className="tnum text-ink-3">({stops.length}/{MAX_ROUTE})</span></p>
            {stops.length > 0 && (
              <button type="button" onClick={() => { setOrder([]); toast('Đã xóa lộ trình'); }} className="inline-flex items-center gap-1 text-[13px] font-medium text-coral">
                <Trash className="size-3.5" /> Xóa hết
              </button>
            )}
          </div>
          {stops.length === 0 ? (
            <EmptyState icon={<Route className="size-6" />} title="Chưa có điểm nào">
              Thêm 2–6 mô hình từ Bản đồ, Bảng số liệu hoặc danh sách Cảnh báo sớm.
            </EmptyState>
          ) : (
            <ol className="divide-y divide-hair">
              {stops.map((e, i) => {
                const prev = i === 0 ? start : stops[i - 1].data.coordinates;
                return (
                  <li
                    key={e.record.id}
                    draggable
                    onDragStart={() => (dragFrom.current = i)}
                    onDragOver={(ev) => ev.preventDefault()}
                    onDrop={() => {
                      if (dragFrom.current !== null) move(dragFrom.current, i);
                      dragFrom.current = null;
                    }}
                    className="flex items-center gap-2.5 px-3 py-3"
                  >
                    <GripVertical className="size-4 shrink-0 cursor-grab text-ink-3" aria-hidden />
                    <span className="tnum grid size-7 shrink-0 place-items-center rounded-full bg-brand text-[13px] font-bold text-white">{i + 1}</span>
                    <button type="button" onClick={() => openRecord(e.record.id)} className="min-w-0 flex-1 text-left">
                      <span className="block truncate text-[14.5px] font-medium">{e.data.modelName}</span>
                      <span className="tnum block text-[12.5px] text-ink-2">{e.data.ward} • cách điểm trước {formatKm(haversineKm(prev, e.data.coordinates))}</span>
                    </button>
                    <div className="flex shrink-0">
                      <button type="button" aria-label="Đưa lên" disabled={i === 0} onClick={() => move(i, i - 1)} className="grid size-8 place-items-center rounded-full hover:bg-black/5 disabled:opacity-25"><ArrowUp className="size-4" /></button>
                      <button type="button" aria-label="Đưa xuống" disabled={i === stops.length - 1} onClick={() => move(i, i + 1)} className="grid size-8 place-items-center rounded-full hover:bg-black/5 disabled:opacity-25"><ArrowDown className="size-4" /></button>
                      <button type="button" aria-label="Bỏ khỏi lộ trình" onClick={() => removeFromRoute(e.record.id)} className="grid size-8 place-items-center rounded-full hover:bg-black/5"><X className="size-4" /></button>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          {stops.length > 0 && (
            <div className="border-t border-hair p-4">
              <div className="flex items-baseline justify-between">
                <span className="text-[13px] text-ink-2">Ước tính quãng đường</span>
                <span className="tnum text-[26px] font-bold tracking-tight">{formatKm(total)}</span>
              </div>
              <p className="text-[12px] text-ink-3">Tính theo đường chim bay; đường thực tế thường dài hơn 20–40%.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <PillButton size="sm" variant="secondary" icon={<Sparkles className="size-4" />} onClick={optimize} disabled={stops.length < 2}>Tối ưu thứ tự ghé</PillButton>
                <a
                  href={stops.length >= 2 ? googleMapsRouteUrl(start, stopPts.map((s) => s.coordinates)) : undefined}
                  target="_blank"
                  rel="noreferrer"
                  aria-disabled={stops.length < 2}
                  className={cx('inline-flex h-8 items-center gap-1.5 rounded-full bg-brand px-3.5 text-[13px] font-medium text-white', stops.length < 2 && 'pointer-events-none opacity-45')}
                >
                  <Navigation className="size-3.5" /> Mở lộ trình Google Maps <ExternalLink className="size-3" />
                </a>
              </div>
              {stops.length < 2 && <p className="mt-2 text-[12.5px] text-[#B45309]">Cần ít nhất 2 điểm để tối ưu và mở dẫn đường.</p>}
            </div>
          )}
        </div>

        {suggestions.length > 0 && stops.length < MAX_ROUTE && (
          <div className="rounded-[22px] bg-white p-4 shadow-tile">
            <p className="text-[13px] font-medium text-ink-2">Gợi ý thêm từ Cảnh báo sớm</p>
            <ul className="mt-2 space-y-1">
              {suggestions.map((e) => (
                <li key={e.record.id} className="flex items-center justify-between gap-2 text-[14px]">
                  <span className="min-w-0 truncate">{e.data.modelName} <span className="text-ink-3">• {e.data.ward}</span></span>
                  <button type="button" onClick={() => addToRoute([e.record.id])} className="shrink-0 rounded-full bg-brand-soft px-2.5 py-1 text-[12.5px] font-medium text-brand-deep">+ Thêm</button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <RouteMiniMap start={start} stops={stopPts} />
    </div>
  );
}
