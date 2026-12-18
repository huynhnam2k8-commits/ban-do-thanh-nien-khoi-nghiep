import type { LatLng } from '../types/startup';

const R = 6371; // bán kính Trái Đất (km)
const rad = (d: number) => (d * Math.PI) / 180;

/** Khoảng cách đường chim bay giữa hai điểm (km), công thức Haversine. */
export function haversineKm(a: LatLng, b: LatLng): number {
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Tổng quãng đường đi lần lượt start → p1 → p2 → … (km). */
export function routeDistanceKm(start: LatLng, stops: LatLng[]): number {
  let total = 0;
  let prev = start;
  for (const p of stops) {
    total += haversineKm(prev, p);
    prev = p;
  }
  return total;
}

/**
 * Sắp thứ tự ghé bằng thuật toán láng giềng gần nhất (Nearest Neighbor):
 * từ điểm hiện tại luôn đi tới điểm chưa ghé gần nhất.
 * shortcut: heuristic, không đảm bảo tối ưu tuyệt đối; với 2–6 điểm sai số nhỏ, đủ cho đi thực địa.
 */
export function nearestNeighborOrder<T extends { coordinates: LatLng }>(start: LatLng, items: T[]): T[] {
  const left = [...items];
  const out: T[] = [];
  let cur = start;
  while (left.length) {
    let best = 0;
    let bestD = Infinity;
    left.forEach((it, i) => {
      const d = haversineKm(cur, it.coordinates);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    });
    const [next] = left.splice(best, 1);
    out.push(next);
    cur = next.coordinates;
  }
  return out;
}

const ll = (p: LatLng) => `${p.lat.toFixed(6)},${p.lng.toFixed(6)}`;

/** URL chỉ đường Google Maps nhiều điểm dừng (điểm cuối là đích, các điểm giữa là waypoints). */
export function googleMapsRouteUrl(origin: LatLng, stops: LatLng[]): string {
  if (!stops.length) return '';
  const dest = stops[stops.length - 1];
  const params = new URLSearchParams({ api: '1', origin: ll(origin), destination: ll(dest), travelmode: 'driving' });
  const mids = stops.slice(0, -1);
  if (mids.length) params.set('waypoints', mids.map(ll).join('|'));
  return `https://www.google.com/maps/dir/?${params.toString()}`;
}

/** Chỉ đường tới một điểm (thiết bị tự lấy vị trí xuất phát). */
export const googleMapsDirectionsTo = (p: LatLng) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(ll(p))}`;
