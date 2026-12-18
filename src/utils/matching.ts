import { SECTOR_COMPLEMENTS, SECTOR_SHORT } from '../data/constants';
import type { EnrichedRecord } from '../types/startup';
import { formatKm } from './format';
import { haversineKm } from './geo';

export interface EcosystemMatch {
  item: EnrichedRecord;
  score: number;
  distanceKm: number;
  reasons: string[];
  /** Dòng lý do ngắn, ví dụ "Cách 3,2 km • Cung cấp bao bì – thiết kế" */
  summary: string;
}

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export const isComplementSector = (a: EnrichedRecord, b: EnrichedRecord) =>
  SECTOR_COMPLEMENTS[a.data.sector].includes(b.data.sector) || SECTOR_COMPLEMENTS[b.data.sector].includes(a.data.sector);

/**
 * Gợi ý đối tác chuỗi cung ứng nội bộ:
 * khớp nhu cầu ↔ năng lực cung cấp (hai chiều) + bổ trợ ngành + ưu tiên gần nhau.
 */
export function findEcosystemMatches(target: EnrichedRecord, allRecords: EnrichedRecord[], limit = 4): EcosystemMatch[] {
  const needs = target.data.ecosystemNeeds ?? [];
  const offers = target.data.ecosystemOffers ?? [];
  const results: EcosystemMatch[] = [];

  for (const other of allRecords) {
    if (other.record.id === target.record.id || other.data.activityStatus === 'closed') continue;
    const reasons: string[] = [];
    let score = 0;

    for (const tag of needs) {
      if (other.data.ecosystemOffers?.includes(tag)) {
        score += 30;
        reasons.push(`Cung cấp ${lower(tag)}`);
      }
    }
    for (const tag of offers) {
      if (other.data.ecosystemNeeds?.includes(tag)) {
        score += 20;
        reasons.push(`Đang cần ${lower(tag)} bạn có`);
      }
    }
    if (isComplementSector(target, other)) {
      score += 15;
      reasons.push(`Bổ trợ ngành ${SECTOR_SHORT[other.data.sector]}`);
    }
    if (!score) continue;

    const distanceKm = haversineKm(target.data.coordinates, other.data.coordinates);
    score += Math.max(0, 20 - distanceKm); // gần nhau thì dễ hợp tác
    results.push({ item: other, score, distanceKm, reasons, summary: [`Cách ${formatKm(distanceKm)}`, reasons[0]].join(' • ') });
  }

  return results.sort((a, b) => b.score - a.score).slice(0, limit);
}
