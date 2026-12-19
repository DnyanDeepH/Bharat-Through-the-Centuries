import { getEventTypeLabel, getRegionLabel, REGIONS } from './constants';
import type { EventTypeId, HistoricalEvent, Language, RegionId } from '../types/archive';

export type RouteCategory = 'campaign' | 'exodus';

export interface HistoricalRoute {
  id: string;
  name: string;
  name_hi: string;
  category: RouteCategory;
  start_year: number;
  end_year: number;
  waypoints: [number, number][];
  linked_event_id: string;
  primary_source_note: string;
  summary: string;
}

export interface ProjectedRouteGeometry {
  route: HistoricalRoute;
  svgPath: string;
  startPoint: [number, number];
  endPoint: [number, number];
  midPoint: [number, number];
  arrowAngleDeg: number;
}

export type RegionalMotifType =
  | 'gangetic'
  | 'himalaya_kashmir'
  | 'bengal_delta'
  | 'indus_punjab'
  | 'western_coast'
  | 'deccan_south'
  | 'frontier_gandhara';

export interface RegionalImpactCardData {
  regionId: RegionId;
  label: string;
  motif: RegionalMotifType;
  eventCount: number;
  earliestYear: number;
  latestYear: number;
  targetedCount: number;
  broadCount: number;
  contextualCount: number;
  dominantTypeId: EventTypeId | null;
  dominantTypeLabel: string;
  featuredEventTitle: string;
  featuredEventId: string;
}

const REGION_MOTIF_MAP: Record<RegionId, RegionalMotifType> = {
  gangetic_plain: 'gangetic',
  kashmir: 'himalaya_kashmir',
  himalaya: 'himalaya_kashmir',
  bengal: 'bengal_delta',
  bangladesh_post_1947: 'bengal_delta',
  assam: 'bengal_delta',
  odisha: 'bengal_delta',
  punjab: 'indus_punjab',
  sindh: 'indus_punjab',
  pakistan_post_1947: 'indus_punjab',
  gujarat: 'western_coast',
  rajputana: 'western_coast',
  malwa: 'western_coast',
  goa: 'western_coast',
  deccan: 'deccan_south',
  karnataka: 'deccan_south',
  tamil_nadu: 'deccan_south',
  kerala: 'deccan_south',
  gandhara_afghanistan: 'frontier_gandhara',
};

/**
 * Filters documented campaign and exodus routes according to the map's
 * timeline slider ceiling and active route category toggle.
 */
export function filterHistoricalRoutes(
  routes: HistoricalRoute[],
  yearCeiling: number,
  filterByYear: boolean,
  categoryFilter: 'all' | RouteCategory
): HistoricalRoute[] {
  return routes.filter((r) => {
    if (categoryFilter !== 'all' && r.category !== categoryFilter) {
      return false;
    }
    if (filterByYear && r.start_year > yearCeiling) {
      return false;
    }
    return true;
  });
}

/**
 * Projects a sequence of geographic [lng, lat] waypoints into a smooth quadratic/Catmull-like
 * SVG path plus terminal arrowhead angle for animated flow overlays on the D3-geo map.
 */
export function buildRouteSvgPath(
  route: HistoricalRoute,
  project: (coords: [number, number]) => [number, number] | null
): ProjectedRouteGeometry | null {
  const pts: [number, number][] = [];
  for (const wp of route.waypoints) {
    const projected = project(wp);
    if (projected && Number.isFinite(projected[0]) && Number.isFinite(projected[1])) {
      pts.push(projected);
    }
  }
  if (pts.length < 2) return null;

  // Build smooth SVG quadratic spline passing gently through waypoints
  let d = `M ${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  if (pts.length === 2) {
    const mx = (pts[0][0] + pts[1][0]) / 2;
    const my = (pts[0][1] + pts[1][1]) / 2;
    const dx = pts[1][0] - pts[0][0];
    const dy = pts[1][1] - pts[0][1];
    // Subtle perpendicular curvature for visual clarity
    const cx = mx - dy * 0.14;
    const cy = my + dx * 0.14;
    d += ` Q ${cx.toFixed(1)},${cy.toFixed(1)} ${pts[1][0].toFixed(1)},${pts[1][1].toFixed(1)}`;
  } else {
    for (let i = 1; i < pts.length - 1; i++) {
      const xc = (pts[i][0] + pts[i + 1][0]) / 2;
      const yc = (pts[i][1] + pts[i + 1][1]) / 2;
      d += ` Q ${pts[i][0].toFixed(1)},${pts[i][1].toFixed(1)} ${xc.toFixed(1)},${yc.toFixed(1)}`;
    }
    const last = pts[pts.length - 1];
    d += ` T ${last[0].toFixed(1)},${last[1].toFixed(1)}`;
  }

  const prev = pts[pts.length - 2];
  const end = pts[pts.length - 1];
  const arrowAngleDeg = (Math.atan2(end[1] - prev[1], end[0] - prev[0]) * 180) / Math.PI;
  const midIdx = Math.floor(pts.length / 2);

  return {
    route,
    svgPath: d,
    startPoint: pts[0],
    endPoint: end,
    midPoint: pts[midIdx],
    arrowAngleDeg,
  };
}

/**
 * Aggregates live public events into visually scannable Regional Impact Infographic cards,
 * ordered by documented record density.
 */
export function buildRegionalImpactCards(
  events: HistoricalEvent[],
  lang: Language = 'en'
): RegionalImpactCardData[] {
  const byRegion = new Map<RegionId, HistoricalEvent[]>();

  for (const ev of events) {
    const list = byRegion.get(ev.region) ?? [];
    list.push(ev);
    byRegion.set(ev.region, list);
  }

  const cards: RegionalImpactCardData[] = [];

  for (const reg of REGIONS) {
    const list = byRegion.get(reg.id);
    if (!list || list.length === 0) continue;

    const sortedByDate = [...list].sort((a, b) => a.date_start - b.date_start);
    const earliestYear = sortedByDate[0].date_start;
    const latestYear = Math.max(...sortedByDate.map((e) => e.date_end));

    let targetedCount = 0;
    let broadCount = 0;
    let contextualCount = 0;
    const typeFreq = new Map<EventTypeId, number>();

    for (const ev of list) {
      if (ev.is_contextual || ev.target_scope === 'Contextual historical record') {
        contextualCount += 1;
      } else if (ev.target_scope === 'Hindus specifically targeted') {
        targetedCount += 1;
      } else {
        broadCount += 1;
      }
      for (const tid of ev.type) {
        typeFreq.set(tid, (typeFreq.get(tid) ?? 0) + 1);
      }
    }

    let dominantTypeId: EventTypeId | null = null;
    let bestTypeCount = -1;
    for (const [tid, cnt] of typeFreq.entries()) {
      if (cnt > bestTypeCount) {
        bestTypeCount = cnt;
        dominantTypeId = tid;
      }
    }

    // Prefer a well-documented non-contextual featured event if available
    const featured =
      list.find((e) => !e.is_contextual && e.confidence === 'well-documented') ?? sortedByDate[0];

    cards.push({
      regionId: reg.id,
      label: getRegionLabel(reg.id, lang),
      motif: REGION_MOTIF_MAP[reg.id] ?? 'gangetic',
      eventCount: list.length,
      earliestYear,
      latestYear,
      targetedCount,
      broadCount,
      contextualCount,
      dominantTypeId,
      dominantTypeLabel: dominantTypeId ? getEventTypeLabel(dominantTypeId, lang) : 'Documented record',
      featuredEventTitle: lang === 'hi' ? featured.title_hi : featured.title,
      featuredEventId: featured.id,
    });
  }

  return cards.sort((a, b) => b.eventCount - a.eventCount || a.earliestYear - b.earliestYear);
}
