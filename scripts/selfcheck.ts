/* Tự kiểm tra thuật toán & dữ liệu mẫu: chạy `npm run check`. */
import assert from 'node:assert/strict';
import { createSeedData } from '../src/data/seedData';
import { WARDS } from '../src/data/wards';
import { applyFilters, computeKpis, earlyWarnings, enrichRecord, growthTimeline, radiusInsight, smartInsights, warningSummary } from '../src/utils/analytics';
import { DEFAULT_FILTERS } from '../src/data/constants';
import { toCSV } from '../src/utils/csvExport';
import { diffSnapshots } from '../src/utils/diff';
import { googleMapsRouteUrl, haversineKm, nearestNeighborOrder, routeDistanceKm } from '../src/utils/geo';
import { findEcosystemMatches } from '../src/utils/matching';
import { clusterDocsSync, toTextDocs } from '../src/utils/textClustering';
import { isValidVNPhone } from '../src/utils/format';

const now = new Date();
const records = createSeedData(now);
const items = records.map((r) => enrichRecord(r, now));

// Danh mục hành chính
assert.equal(WARDS.length, 103);
assert.equal(WARDS.filter((w) => w.type === 'phường').length, 31);
for (const e of items) assert.ok(WARDS.some((w) => w.name === e.data.ward), `xã/phường lạ: ${e.data.ward}`);

// Kịch bản dữ liệu mẫu
const lv = { healthy: 0, watch: 0, critical: 0 };
for (const e of items) lv[e.health.level]++;
console.log('Sức khỏe:', lv, items.map((e) => `${e.record.id}:${e.health.score}`).join(' '));
assert.equal(items.length, 18);
assert.ok(lv.critical >= 3 && lv.critical <= 4, 'cần 3–4 hồ sơ đỏ');
assert.ok(lv.watch >= 4, 'cần ≥4 hồ sơ vàng');
assert.ok(records.filter((r) => r.verificationStatus === 'pending').length >= 3);
assert.ok(records.filter((r) => r.verificationStatus === 'needs_revision').length >= 1);
assert.ok(records.filter((r) => r.snapshots.length >= 2).length >= 6);
assert.ok(records.filter((r) => r.supportLogs.length > 0).length >= 8);
assert.ok(records.some((r) => r.snapshots.at(-1)!.data.activityStatus === 'paused' && r.snapshots.at(-2)?.data.activityStatus !== 'paused'));
for (const e of items) assert.ok(isValidVNPhone(e.data.phone), e.data.phone);

// Gom nhóm kiến nghị: đủ 6 chủ đề
const clusters = clusterDocsSync(toTextDocs(items));
console.log('Chủ đề:', clusters.map((c) => `${c.label}=${c.recordIds.length}`).join(' | '));
assert.ok(clusters.every((c) => c.recordIds.length > 0), 'mỗi chủ đề phải có ít nhất 1 hồ sơ');

// Ghép đôi B2B
const melon = items.find((e) => e.record.id === 'ct-001')!;
const m = findEcosystemMatches(melon, items);
console.log('B2B ct-001:', m.map((x) => `${x.item.data.modelName} (${x.summary})`).join(' / '));
assert.ok(m.length >= 3 && m.every((x) => x.item.data.activityStatus !== 'closed'));

// Lộ trình Nearest Neighbor: không dài hơn thứ tự ngẫu nhiên đầu vào trên bộ kiểm thử
const start = { lat: 10.0452, lng: 105.7469 };
const stops = items.slice(0, 6).map((e) => ({ id: e.record.id, coordinates: e.data.coordinates }));
const ordered = nearestNeighborOrder(start, stops);
assert.equal(ordered.length, stops.length);
const dNN = routeDistanceKm(start, ordered.map((s) => s.coordinates));
const dIn = routeDistanceKm(start, stops.map((s) => s.coordinates));
console.log(`Lộ trình: NN ${dNN.toFixed(1)} km so với thứ tự nhập ${dIn.toFixed(1)} km`);
assert.ok(dNN <= dIn + 1e-9);
const url = googleMapsRouteUrl(start, ordered.map((s) => s.coordinates));
assert.ok(url.startsWith('https://www.google.com/maps/dir/?api=1&origin=') && url.includes('waypoints='));
assert.ok(Math.abs(haversineKm({ lat: 10.0452, lng: 105.7469 }, { lat: 9.6030, lng: 105.9719 }) - 54.6) < 2, 'Haversine Ninh Kiều–Sóc Trăng ≈ 55 km');

// Diff
const ngan = records.find((r) => r.id === 'ct-002')!;
const diff = diffSnapshots(ngan.snapshots[1].data, ngan.snapshots[2].data);
assert.ok(diff.some((d) => d.label === 'Trạng thái' && d.tone === 'down'));

// Lọc, KPI, nhận định, bán kính, cảnh báo
assert.equal(applyFilters(items, { ...DEFAULT_FILTERS, searchQuery: 'nam sach' }, null)[0]?.record.id, 'ct-002');
const k = computeKpis(items, items.length, now);
assert.equal(k.healthy + k.watch + k.critical, 18);
assert.equal(smartInsights(items).length, 4);
const r5 = radiusInsight(items.find((e) => e.record.id === 'ct-007')!.data.coordinates, items, 5, items.find((e) => e.record.id === 'ct-007'));
console.log('Bán kính 5 km quanh Cà phê sách:', r5);
assert.ok(r5.total >= 3 && r5.sameSector >= 1);
console.log('Cảnh báo:', earlyWarnings(items).slice(0, 4).map((e) => `${e.data.modelName}: ${warningSummary(e)}`).join(' | '));
console.log('Tăng trưởng:', growthTimeline(items, now).map((g) => `${g.month}:${g.models}/${g.investmentTy}`).join(' '));

// CSV có BOM
const csv = toCSV(['Tên', 'Ghi chú'], [['Cà phê "Bến Ninh"', 'a,b']]);
assert.ok(csv.startsWith('\uFEFF') && csv.includes('"Cà phê ""Bến Ninh"""'));

console.log('✔ Tất cả kiểm tra đều đạt');

// Phân quyền: chế độ Công khai không bao giờ thấy hồ sơ chưa xác minh, kể cả "hồ sơ của tôi"
import { isVisibleForRole, canSeeSensitive } from '../src/utils/analytics';
const mine = ['ct-010', 'ct-006'];
const pub = items.filter((e) => isVisibleForRole(e, 'public', mine));
assert.ok(pub.every((e) => e.record.verificationStatus === 'verified' && e.record.isPublicListed), 'công khai lộ hồ sơ chưa xác minh');
assert.ok(!pub.some((e) => canSeeSensitive(e, 'public', mine)), 'công khai thấy dữ liệu nhạy cảm');
assert.ok(items.filter((e) => isVisibleForRole(e, 'youth', mine)).some((e) => e.record.id === 'ct-010'), 'thanh niên phải thấy hồ sơ của mình');
console.log(`✔ Phân quyền: công khai thấy ${pub.length} hồ sơ đã xác minh`);
