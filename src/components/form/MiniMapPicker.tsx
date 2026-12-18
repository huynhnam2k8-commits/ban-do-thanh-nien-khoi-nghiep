import { LocateFixed } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type Leaflet from 'leaflet';
import { useStartup } from '../../context/StartupContext';
import { CITY_CENTER, wardByName } from '../../data/wards';
import type { LatLng } from '../../types/startup';
import { L, pinIcon, tileLayer, watchSize } from '../map/leaflet';
import { getCurrentPosition } from '../ui/hooks';
import { PillButton } from '../ui/primitives';

/** Bản đồ mini: chạm để ghim, kéo ghim để chỉnh, hoặc lấy GPS hiện tại. */
export function MiniMapPicker({ value, onChange, ward, invalid }: { value: LatLng | null; onChange: (p: LatLng) => void; ward: string; invalid?: boolean }) {
  const { toast } = useStartup();
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const marker = useRef<Leaflet.Marker | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const start = value ?? CITY_CENTER;
    const map = L.map(el.current!, { zoomControl: true, maxZoom: 19, scrollWheelZoom: false }).setView([start.lat, start.lng], value ? 15 : 11);
    map.attributionControl.setPrefix(false);
    tileLayer('light').addTo(map);
    map.on('click', (e) => onChangeRef.current({ lat: +e.latlng.lat.toFixed(6), lng: +e.latlng.lng.toFixed(6) }));
    mapRef.current = map;
    const stop = watchSize(map, el.current!);
    return () => {
      stop();
      map.remove();
      marker.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (!value) {
      marker.current?.remove();
      marker.current = null;
      return;
    }
    if (!marker.current) {
      marker.current = L.marker([value.lat, value.lng], { icon: pinIcon('#0071E3', { selected: true }), draggable: true, autoPan: true }).addTo(map);
      marker.current.on('dragend', () => {
        const p = marker.current!.getLatLng();
        onChangeRef.current({ lat: +p.lat.toFixed(6), lng: +p.lng.toFixed(6) });
      });
    } else marker.current.setLatLng([value.lat, value.lng]);
  }, [value]);

  // Chọn xã/phường mà chưa ghim → đưa bản đồ về khu vực đó cho dễ chạm
  useEffect(() => {
    const c = wardByName(ward)?.center;
    if (c && !value) mapRef.current?.flyTo(c, 14, { duration: 0.8 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ward]);

  const locate = async () => {
    setBusy(true);
    try {
      const p = await getCurrentPosition();
      onChange(p);
      mapRef.current?.flyTo([p.lat, p.lng], 16, { duration: 0.8 });
      toast('Đã ghim theo vị trí hiện tại. Kéo ghim nếu cần chỉnh.');
    } catch (err) {
      toast((err as Error).message, 'warning');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <div className={`relative isolate overflow-hidden rounded-[18px] ring-1 ${invalid ? 'ring-coral' : 'ring-hair-strong'}`}>
        <div ref={el} className="h-[260px] w-full" aria-label="Bản đồ chọn vị trí cơ sở" />
        <div className="absolute right-3 top-3 z-[500]">
          <PillButton size="sm" icon={<LocateFixed className="size-4" />} onClick={locate} disabled={busy}>
            {busy ? 'Đang lấy vị trí…' : 'Lấy vị trí hiện tại'}
          </PillButton>
        </div>
      </div>
      <p className="tnum mt-1.5 text-[12.5px] text-ink-3">
        {value ? `Đã ghim: ${value.lat.toFixed(5)}, ${value.lng.toFixed(5)}. Kéo ghim hoặc chạm chỗ khác để chỉnh.` : 'Chạm lên bản đồ để ghim vị trí cơ sở, hoặc dùng nút lấy vị trí hiện tại.'}
      </p>
    </div>
  );
}
