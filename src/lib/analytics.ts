import { ALL_EVENT_TYPES, PERPETRATOR_CATEGORIES, REGIONS } from './constants';
import type { EventTypeId, HistoricalEvent, PerpetratorCategory, RegionId } from '../types/archive';

export interface CenturyBucket {
  centuryStart: number;
  label: string;
  targeted: number;
  broad: number;
  contextual: number;
  total: number;
}

export interface CountBreakdownRow<T extends string> {
  id: T;
  label: string;
  count: number;
  targetedCount: number;
  broadCount: number;
}

/**
 * Groups events into chronological century buckets (700 CE through 2099 CE)
 * split by analytical target scope so the reader can inspect temporal waves visually.
 */
export function buildCenturyHistogram(events: HistoricalEvent[]): CenturyBucket[] {
  const buckets: CenturyBucket[] = [];
  for (let start = 700; start <= 2000; start += 100) {
    const centuryNum = Math.floor(start / 100) + 1;
    const suffix =
      centuryNum === 21 ? 'st' : centuryNum === 22 ? 'nd' : centuryNum === 23 ? 'rd' : 'th';
    buckets.push({
      centuryStart: start,
      label: `${centuryNum}${suffix} c.`,
      targeted: 0,
      broad: 0,
      contextual: 0,
      total: 0,
    });
  }

  for (const ev of events) {
    const bucketStart = Math.max(700, Math.min(2000, Math.floor(ev.date_start / 100) * 100));
    const bucket = buckets.find((b) => b.centuryStart === bucketStart);
    if (!bucket) continue;
    bucket.total += 1;
    if (ev.is_contextual || ev.target_scope === 'Contextual historical record') {
      bucket.contextual += 1;
    } else if (ev.target_scope === 'Hindus specifically targeted') {
      bucket.targeted += 1;
    } else {
      bucket.broad += 1;
    }
  }

  return buckets;
}

export function buildEventTypeBreakdown(
  events: HistoricalEvent[],
  lang: 'en' | 'hi' = 'en'
): CountBreakdownRow<EventTypeId>[] {
  const map = new Map<EventTypeId, { count: number; targeted: number; broad: number }>();

  for (const ev of events) {
    for (const typeId of ev.type) {
      const cur = map.get(typeId) ?? { count: 0, targeted: 0, broad: 0 };
      cur.count += 1;
      if (ev.target_scope === 'Hindus specifically targeted') cur.targeted += 1;
      else if (ev.target_scope === 'Indians broadly (Hindus among victims)') cur.broad += 1;
      map.set(typeId, cur);
    }
  }

  return ALL_EVENT_TYPES.map((t) => {
    const stats = map.get(t.id) ?? { count: 0, targeted: 0, broad: 0 };
    return {
      id: t.id,
      label: t[lang],
      count: stats.count,
      targetedCount: stats.targeted,
      broadCount: stats.broad,
    };
  })
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count);
}

export function buildPerpetratorBreakdown(
  events: HistoricalEvent[],
  lang: 'en' | 'hi' = 'en'
): CountBreakdownRow<PerpetratorCategory>[] {
  const map = new Map<PerpetratorCategory, { count: number; targeted: number; broad: number }>();

  for (const ev of events) {
    const cur = map.get(ev.perpetrator_category) ?? { count: 0, targeted: 0, broad: 0 };
    cur.count += 1;
    if (ev.target_scope === 'Hindus specifically targeted') cur.targeted += 1;
    else if (ev.target_scope === 'Indians broadly (Hindus among victims)') cur.broad += 1;
    map.set(ev.perpetrator_category, cur);
  }

  return PERPETRATOR_CATEGORIES.map((p) => {
    const stats = map.get(p.id) ?? { count: 0, targeted: 0, broad: 0 };
    return {
      id: p.id,
      label: p[lang],
      count: stats.count,
      targetedCount: stats.targeted,
      broadCount: stats.broad,
    };
  })
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count);
}

export function buildRegionBreakdown(
  events: HistoricalEvent[],
  lang: 'en' | 'hi' = 'en'
): CountBreakdownRow<RegionId>[] {
  const map = new Map<RegionId, { count: number; targeted: number; broad: number }>();

  for (const ev of events) {
    const cur = map.get(ev.region) ?? { count: 0, targeted: 0, broad: 0 };
    cur.count += 1;
    if (ev.target_scope === 'Hindus specifically targeted') cur.targeted += 1;
    else if (ev.target_scope === 'Indians broadly (Hindus among victims)') cur.broad += 1;
    map.set(ev.region, cur);
  }

  return REGIONS.map((r) => {
    const stats = map.get(r.id) ?? { count: 0, targeted: 0, broad: 0 };
    return {
      id: r.id,
      label: r[lang],
      count: stats.count,
      targetedCount: stats.targeted,
      broadCount: stats.broad,
    };
  })
    .filter((row) => row.count > 0)
    .sort((a, b) => b.count - a.count);
}
