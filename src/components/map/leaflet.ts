import Leaflet from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { ACTIVITY_COLORS, HEALTH_META, SECTOR_COLORS } from '../../data/constants';
import type { EnrichedRecord, HeatmapMode, PinColorMode } from '../../types/startup';
import './leaflet-global';
import 'leaflet.markercluster';
import 'leaflet.markercluster/dist/MarkerCluster.css';

export const L = Leaflet;

export type BaseLayerKey = 'light' | 'standard' | 'satellite';
interface BaseDef {
  label: string;
  url: string;
  labels?: string; // lớp nhãn địa danh phủ lên (nếu có)
  attribution: string;
  maxNativeZoom: number;
  subdomains?: string;
}
// Lưu ý: CARTO Positron nay bắt buộc API key (ảnh nền hiện chữ "API KEY REQUIRED"),
// nên lớp "Sáng tối giản" dùng Esri World Light Gray Canvas, không cần khóa.
const ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services';
export const BASE_LAYERS: Record<BaseLayerKey, BaseDef> = {
  light: {
    label: 'Sáng tối giản',
    url: `${ESRI}/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}`,
    labels: `${ESRI}/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}`,
    attribution: 'Nền &copy; Esri, HERE, Garmin, &copy; OpenStreetMap',
    maxNativeZoom: 16,
  },
  standard: {
    label: 'Bản đồ chuẩn',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxNativeZoom: 19,
  },
  satellite: {
    label: 'Vệ tinh',
    url: `${ESRI}/World_Imagery/MapServer/tile/{z}/{y}/{x}`,
    attribution: 'Ảnh &copy; Esri, Maxar, Earthstar Geographics',
    maxNativeZoom: 18,
  },
};

export const tileLayer = (key: BaseLayerKey): Leaflet.Layer => {
  const b = BASE_LAYERS[key];
  const base = L.tileLayer(b.url, { attribution: b.attribution, maxZoom: 19, maxNativeZoom: b.maxNativeZoom, subdomains: b.subdomains ?? 'abc' });
  if (!b.labels) return base;
  return L.layerGroup([base, L.tileLayer(b.labels, { maxZoom: 19, maxNativeZoom: b.maxNativeZoom, pane: 'shadowPane' })]);
};

export function pinColor(e: EnrichedRecord, mode: PinColorMode): string {
  if (mode === 'sector') return SECTOR_COLORS[e.data.sector];
  if (mode === 'health') return HEALTH_META[e.health.level].color;
  return ACTIVITY_COLORS[e.data.activityStatus];
}

export function pinIcon(color: string, opts: { selected?: boolean; alert?: boolean; drop?: number } = {}) {
  const cls = ['pin', opts.selected && 'is-selected', opts.alert && 'is-alert', opts.drop !== undefined && 'pin-drop'].filter(Boolean).join(' ');
  const delay = opts.drop !== undefined ? `animation-delay:${opts.drop}ms;` : '';
  return L.divIcon({ className: 'pin-wrap', html: `<div class="${cls}" style="--c:${color};${delay}"></div>`, iconSize: [18, 18], iconAnchor: [9, 9] });
}

export const numberIcon = (n: number | string, start = false) =>
  L.divIcon({ className: 'pin-wrap', html: `<div class="pin-num ${start ? 'pin-start' : ''}">${n}</div>`, iconSize: [26, 26], iconAnchor: [13, 13] });

export const meIcon = () => L.divIcon({ className: 'pin-wrap', html: '<div class="me-dot"></div>', iconSize: [16, 16], iconAnchor: [8, 8] });

export function clusterGroup() {
  return L.markerClusterGroup({
    showCoverageOnHover: false,
    maxClusterRadius: 46,
    spiderfyOnMaxZoom: true,
    iconCreateFunction: (c) => {
      const n = c.getChildCount();
      const s = n < 5 ? 36 : n < 10 ? 42 : 50;
      return L.divIcon({ className: 'pin-wrap', html: `<div class="cluster-bubble" style="width:${s}px;height:${s}px">${n}</div>`, iconSize: [s, s] });
    },
  });
}

/* ===== Trọng số bản đồ nhiệt từ dữ liệu thật ===== */
export function heatWeight(e: EnrichedRecord, mode: HeatmapMode, maxInvestment: number): number {
  switch (mode) {
    case 'density':
      return 1;
    case 'investment':
      return maxInvestment ? 0.2 + 0.8 * (Math.log1p(e.data.investmentAmount) / Math.log1p(maxInvestment)) ** 3 : 0;
    case 'loanDemand':
      return e.data.nhcsxhLoan.status === 'planned' ? 1 : e.data.nhcsxhLoan.status === 'borrowed' ? 0.3 : 0;
    case 'risk':
      return e.health.level === 'critical' ? 1 : e.health.level === 'watch' ? 0.55 : 0;
  }
}

/* ===== Lớp bản đồ nhiệt canvas nhẹ, vẽ thẳng trên overlayPane ===== */
let LUT: Uint8ClampedArray | null = null;
function gradientLUT() {
  if (LUT) return LUT;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 1;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 256, 0);
  g.addColorStop(0.1, '#2DD4BF'); // xanh ngọc
  g.addColorStop(0.45, '#A3E635');
  g.addColorStop(0.65, '#FACC15'); // vàng
  g.addColorStop(0.85, '#FB923C');
  g.addColorStop(1, '#EF4444'); // đỏ san hô
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 1);
  LUT = ctx.getImageData(0, 0, 256, 1).data;
  return LUT;
}

export interface HeatPoint {
  lat: number;
  lng: number;
  w: number;
}

export class HeatLayer extends L.Layer {
  private canvas: HTMLCanvasElement | null = null;
  private points: HeatPoint[];
  private host: Leaflet.Map | null = null;

  constructor(points: HeatPoint[] = []) {
    super();
    this.points = points;
  }

  setPoints(points: HeatPoint[]) {
    this.points = points;
    this.redraw();
    return this;
  }

  onAdd(map: Leaflet.Map) {
    this.host = map;
    // leaflet-zoom-hide: Leaflet tự ẩn lớp trong lúc phóng to/thu nhỏ, vẽ lại khi xong
    this.canvas = L.DomUtil.create('canvas', 'heat-canvas leaflet-zoom-hide') as HTMLCanvasElement;
    map.getPanes().overlayPane.appendChild(this.canvas);
    map.on('moveend zoomend resize viewreset', this.redraw, this);
    this.redraw();
    return this;
  }

  onRemove(map: Leaflet.Map) {
    map.off('moveend zoomend resize viewreset', this.redraw, this);
    if (this.canvas) L.DomUtil.remove(this.canvas);
    this.canvas = null;
    this.host = null;
    return this;
  }

  redraw() {
    const map = this.host;
    const canvas = this.canvas;
    if (!map || !canvas) return;
    const size = map.getSize();
    L.DomUtil.setPosition(canvas, map.containerPointToLayerPoint([0, 0]));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(size.x * dpr));
    canvas.height = Math.max(1, Math.round(size.y * dpr));
    canvas.style.width = `${size.x}px`;
    canvas.style.height = `${size.y}px`;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size.x, size.y);
    const radius = Math.min(120, Math.max(34, 26 * Math.pow(1.4, map.getZoom() - 10)));

    for (const p of this.points) {
      if (p.w <= 0) continue;
      const pt = map.latLngToContainerPoint([p.lat, p.lng]);
      if (pt.x < -radius || pt.y < -radius || pt.x > size.x + radius || pt.y > size.y + radius) continue;
      const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, radius);
      g.addColorStop(0, `rgba(0,0,0,${0.72 * p.w})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(pt.x - radius, pt.y - radius, radius * 2, radius * 2);
    }

    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = img.data;
    const lut = gradientLUT();
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3];
      if (a < 6) {
        d[i + 3] = 0;
        continue;
      }
      const j = a * 4;
      d[i] = lut[j];
      d[i + 1] = lut[j + 1];
      d[i + 2] = lut[j + 2];
      d[i + 3] = Math.min(215, 40 + a * 1.05);
    }
    ctx.putImageData(img, 0, 0);
  }
}

/** Gọi invalidateSize mỗi khi khung bản đồ đổi kích thước (đổi tab, thu gọn panel, xoay màn hình). */
export function watchSize(map: Leaflet.Map, el: HTMLElement) {
  const ro = new ResizeObserver(() => map.invalidateSize({ debounceMoveend: true }));
  ro.observe(el);
  return () => ro.disconnect();
}
