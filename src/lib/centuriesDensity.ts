import { ALL_EVENT_TYPES } from './constants';
import type { EventTypeId, HistoricalEvent, Language } from '../types/archive';

export const TIMELINE_MIN_YEAR = 700;
export const TIMELINE_MAX_YEAR = 2025;

export type DensityBandwidthMode = 'adaptive' | 'broad' | 'fine';

export type EventTypeFamilyId =
  | 'violence_massacre'
  | 'temple_heritage'
  | 'coercion_captivity'
  | 'displacement_riots'
  | 'fiscal_famine_state'
  | 'contextual_balance';

export interface EventTypeFamilyMeta {
  id: EventTypeFamilyId;
  en: string;
  hi: string;
  color: string;
  types: EventTypeId[];
}

export const EVENT_TYPE_FAMILIES: EventTypeFamilyMeta[] = [
  {
    id: 'violence_massacre',
    en: 'Massacre & Revolt Suppression',
    hi: 'नरसंहार व विद्रोह दमन',
    color: '#9A3412',
    types: ['massacre', 'revolt_suppression'],
  },
  {
    id: 'temple_heritage',
    en: 'Temple Destruction & Desecration',
    hi: 'मंदिर ध्वंस व अपवित्रीकरण',
    color: '#B45309',
    types: ['temple_destruction'],
  },
  {
    id: 'coercion_captivity',
    en: 'Forced Conversion, Enslavement & Abduction',
    hi: 'धर्मांतरण, दासता व अपहरण',
    color: '#7C2D12',
    types: ['forced_conversion', 'enslavement', 'abduction'],
  },
  {
    id: 'displacement_riots',
    en: 'Exodus, Displacement & Communal Riots',
    hi: 'पलायन, विस्थापन व दंगे',
    color: '#6B21A8',
    types: ['exodus', 'riot'],
  },
  {
    id: 'fiscal_famine_state',
    en: 'Jizya, Endowment Seizure, Famine & Legal Policies',
    hi: 'जज़िया, अकाल, निधि अधिग्रहण व नीतियाँ',
    color: '#3F6212',
    types: [
      'jizya_tax',
      'state_discrimination',
      'blasphemy_violence',
      'famine_policy',
      'forced_labour_indenture',
    ],
  },
  {
    id: 'contextual_balance',
    en: 'Contextual Balance (Protections & Hindu Rulers)',
    hi: 'संदर्भात्मक संतुलन (संरक्षण व हिंदू शासक)',
    color: '#1E3A8A',
    types: ['contextual_hindu_ruler', 'contextual_protection'],
  },
];

export interface CenturySpan {
  index: number;
  startYear: number;
  endYear: number;
  shortLabel: string;
  fullLabel: string;
  hiLabel: string;
}

export const CENTURY_SPANS: CenturySpan[] = Array.from({ length: 14 }, (_, idx) => {
  const startYear = 700 + idx * 100;
  const endYear = Math.min(TIMELINE_MAX_YEAR, startYear + 99);
  const centuryNum = idx + 8;
  const suffix =
    centuryNum === 21 ? 'st' : centuryNum === 22 ? 'nd' : centuryNum === 23 ? 'rd' : 'th';
  return {
    index: idx,
    startYear,
    endYear,
    shortLabel: `${centuryNum}${suffix} c.`,
    fullLabel: `${centuryNum}${suffix} Century (${startYear}–${endYear} CE)`,
    hiLabel: `${centuryNum}वीं शताब्दी (${startYear}–${endYear} ई.)`,
  };
});

export interface DensityPoint {
  year: number;
  total: number;
  targeted: number;
  broad: number;
  contextual: number;
  families: Record<EventTypeFamilyId, number>;
}

export interface WindowEventTypeStat {
  id: EventTypeId;
  label: string;
  familyId: EventTypeFamilyId;
  color: string;
  count: number;
  shareOfWindowEventsPct: number;
  targetedCount: number;
  broadCount: number;
  contextualCount: number;
}

export interface WindowAnalysis {
  startYear: number;
  endYear: number;
  matchingEvents: HistoricalEvent[];
  eventTypeDistribution: WindowEventTypeStat[];
  targetedCount: number;
  broadCount: number;
  contextualCount: number;
  dominantType: WindowEventTypeStat | null;
  peakYear: number | null;
  peakDensity: number;
}

export interface PackedTimelinePoint {
  event: HistoricalEvent;
  year: number;
  lane: number;
}

export function getFamilyForEventType(typeId: EventTypeId): EventTypeFamilyMeta {
  const found = EVENT_TYPE_FAMILIES.find((f) => f.types.includes(typeId));
  return found ?? EVENT_TYPE_FAMILIES[0];
}

export function getRecommendedBandwidth(
  domainStart: number,
  domainEnd: number,
  mode: DensityBandwidthMode
): number {
  const span = Math.max(25, domainEnd - domainStart);
  if (mode === 'broad') {
    return Math.max(12, Math.min(55, span * 0.045));
  }
  if (mode === 'fine') {
    return Math.max(4, Math.min(20, span * 0.015));
  }
  // Adaptive bandwidth scales smoothly from ~34 yrs at full 1325-yr view down to ~8 yrs at 100-yr century view
  return Math.max(6, Math.min(34, span * 0.026));
}

/**
 * Generates normalized temporal anchor points for an event so multi-decade policies
 * distribute their unit weight across their active years without inflating total count.
 */
function getEventTemporalAnchors(ev: HistoricalEvent): { year: number; weight: number }[] {
  const start = Math.max(TIMELINE_MIN_YEAR, Math.min(TIMELINE_MAX_YEAR, ev.date_start));
  const end = Math.max(start, Math.min(TIMELINE_MAX_YEAR, ev.date_end));
  const span = end - start;

  if (span <= 8) {
    return [{ year: (start + end) / 2, weight: 1 }];
  }

  const steps = Math.min(12, Math.max(2, Math.round(span / 15) + 1));
  const weight = 1 / steps;
  const anchors: { year: number; weight: number }[] = [];
  for (let i = 0; i < steps; i++) {
    const t = steps === 1 ? 0.5 : i / (steps - 1);
    anchors.push({ year: start + span * t, weight });
  }
  return anchors;
}

/**
 * Computes continuous Gaussian Kernel Density Estimation (KDE) curves across [domainStart, domainEnd],
 * expressed in intuitive "documented records per century-equivalent rate" units.
 */
export function computeDensitySeries(
  events: HistoricalEvent[],
  domainStart: number = TIMELINE_MIN_YEAR,
  domainEnd: number = TIMELINE_MAX_YEAR,
  bandwidthYears: number = 32,
  sampleCount: number = 220
): DensityPoint[] {
  const clampedStart = Math.max(TIMELINE_MIN_YEAR, Math.min(TIMELINE_MAX_YEAR - 10, domainStart));
  const clampedEnd = Math.max(clampedStart + 10, Math.min(TIMELINE_MAX_YEAR, domainEnd));
  const sigma = Math.max(3, bandwidthYears);
  const invTwoSigmaSq = 1 / (2 * sigma * sigma);
  const normFactor = 100 / (sigma * Math.sqrt(2 * Math.PI)); // records per 100-year rate

  // Precompute anchors and family shares per event
  const prepared = events.map((ev) => {
    const anchors = getEventTemporalAnchors(ev);
    const scope: 'targeted' | 'broad' | 'contextual' =
      ev.is_contextual || ev.target_scope === 'Contextual historical record'
        ? 'contextual'
        : ev.target_scope === 'Hindus specifically targeted'
          ? 'targeted'
          : 'broad';

    const familySet = new Set<EventTypeFamilyId>();
    for (const typeId of ev.type) {
      familySet.add(getFamilyForEventType(typeId).id);
    }
    const families = Array.from(familySet);
    const familyShare = families.length > 0 ? 1 / families.length : 1;

    return { anchors, scope, families, familyShare };
  });

  const points: DensityPoint[] = [];
  const count = Math.max(40, sampleCount);
  const step = (clampedEnd - clampedStart) / (count - 1);

  for (let i = 0; i < count; i++) {
    const year = clampedStart + i * step;
    let total = 0;
    let targeted = 0;
    let broad = 0;
    let contextual = 0;
    const families: Record<EventTypeFamilyId, number> = {
      violence_massacre: 0,
      temple_heritage: 0,
      coercion_captivity: 0,
      displacement_riots: 0,
      fiscal_famine_state: 0,
      contextual_balance: 0,
    };

    for (const item of prepared) {
      let evContribution = 0;
      for (const anchor of item.anchors) {
        const dy = year - anchor.year;
        // Cutoff beyond 4.5 sigma for fast exact-enough evaluation
        if (Math.abs(dy) > sigma * 4.5) continue;
        evContribution += anchor.weight * Math.exp(-(dy * dy) * invTwoSigmaSq);
      }
      if (evContribution === 0) continue;

      const scaled = evContribution * normFactor;
      total += scaled;
      if (item.scope === 'targeted') targeted += scaled;
      else if (item.scope === 'broad') broad += scaled;
      else contextual += scaled;

      for (const fam of item.families) {
        families[fam] += scaled * item.familyShare;
      }
    }

    points.push({
      year,
      total,
      targeted,
      broad,
      contextual,
      families,
    });
  }

  return points;
}

/**
 * Filters events overlapping the active zoomed window and computes exact
 * event-type distribution, scope splits, and peak density metadata.
 */
export function analyzeTimeWindow(
  events: HistoricalEvent[],
  windowStart: number,
  windowEnd: number,
  densitySeries: DensityPoint[],
  lang: Language = 'en'
): WindowAnalysis {
  const startYear = Math.round(Math.max(TIMELINE_MIN_YEAR, windowStart));
  const endYear = Math.round(Math.min(TIMELINE_MAX_YEAR, windowEnd));

  const matchingEvents = events
    .filter((ev) => ev.date_end >= startYear && ev.date_start <= endYear)
    .sort((a, b) => a.date_start - b.date_start);

  let targetedCount = 0;
  let broadCount = 0;
  let contextualCount = 0;

  const typeMap = new Map<
    EventTypeId,
    { count: number; targeted: number; broad: number; contextual: number }
  >();

  for (const ev of matchingEvents) {
    const isCtx = ev.is_contextual || ev.target_scope === 'Contextual historical record';
    if (isCtx) contextualCount += 1;
    else if (ev.target_scope === 'Hindus specifically targeted') targetedCount += 1;
    else broadCount += 1;

    for (const typeId of ev.type) {
      const cur = typeMap.get(typeId) ?? { count: 0, targeted: 0, broad: 0, contextual: 0 };
      cur.count += 1;
      if (isCtx) cur.contextual += 1;
      else if (ev.target_scope === 'Hindus specifically targeted') cur.targeted += 1;
      else cur.broad += 1;
      typeMap.set(typeId, cur);
    }
  }

  const totalWindowEvents = matchingEvents.length;

  const eventTypeDistribution: WindowEventTypeStat[] = ALL_EVENT_TYPES.map((t) => {
    const stats = typeMap.get(t.id);
    if (!stats || stats.count === 0) return null;
    const family = getFamilyForEventType(t.id);
    return {
      id: t.id,
      label: t[lang],
      familyId: family.id,
      color: family.color,
      count: stats.count,
      shareOfWindowEventsPct:
        totalWindowEvents > 0 ? Math.round((stats.count / totalWindowEvents) * 100) : 0,
      targetedCount: stats.targeted,
      broadCount: stats.broad,
      contextualCount: stats.contextual,
    };
  })
    .filter((row): row is WindowEventTypeStat => row !== null)
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  let peakPoint: DensityPoint | null = null;
  for (const pt of densitySeries) {
    if (!peakPoint || pt.total > peakPoint.total) {
      peakPoint = pt;
    }
  }

  return {
    startYear,
    endYear,
    matchingEvents,
    eventTypeDistribution,
    targetedCount,
    broadCount,
    contextualCount,
    dominantType: eventTypeDistribution[0] ?? null,
    peakYear: peakPoint && peakPoint.total > 0.01 ? Math.round(peakPoint.year) : null,
    peakDensity: peakPoint ? Number(peakPoint.total.toFixed(2)) : 0,
  };
}

/**
 * Assigns non-overlapping vertical lanes to events plotted along the timeline rug
 * based on their current horizontal pixel separation.
 */
export function packEventTimelinePoints(
  events: HistoricalEvent[],
  xProject: (year: number) => number,
  minPixelSpacing: number = 14,
  maxLanes: number = 4
): PackedTimelinePoint[] {
  const sorted = [...events]
    .map((event) => ({
      event,
      year: Math.max(TIMELINE_MIN_YEAR, Math.min(TIMELINE_MAX_YEAR, event.date_start)),
    }))
    .sort((a, b) => a.year - b.year);

  const laneLastX: number[] = Array(maxLanes).fill(-Infinity);
  const packed: PackedTimelinePoint[] = [];

  for (const item of sorted) {
    const x = xProject(item.year);
    let assignedLane = 0;
    let found = false;
    for (let lane = 0; lane < maxLanes; lane++) {
      if (x - laneLastX[lane] >= minPixelSpacing) {
        assignedLane = lane;
        found = true;
        break;
      }
    }
    if (!found) {
      // Pick the lane whose last point is furthest to the left
      let bestLane = 0;
      for (let lane = 1; lane < maxLanes; lane++) {
        if (laneLastX[lane] < laneLastX[bestLane]) {
          bestLane = lane;
        }
      }
      assignedLane = bestLane;
    }
    laneLastX[assignedLane] = x;
    packed.push({ event: item.event, year: item.year, lane: assignedLane });
  }

  return packed;
}

/**
 * Counts how many events overlap each of the 14 centuries (8th–21st c.)
 * for the interactive century quick-zoom selector bar.
 */
export function computeCenturyQuickCounts(
  events: HistoricalEvent[]
): { span: CenturySpan; count: number; targeted: number; broad: number; contextual: number }[] {
  return CENTURY_SPANS.map((span) => {
    let count = 0;
    let targeted = 0;
    let broad = 0;
    let contextual = 0;
    for (const ev of events) {
      if (ev.date_end >= span.startYear && ev.date_start <= span.endYear) {
        count += 1;
        if (ev.is_contextual || ev.target_scope === 'Contextual historical record') {
          contextual += 1;
        } else if (ev.target_scope === 'Hindus specifically targeted') {
          targeted += 1;
        } else {
          broad += 1;
        }
      }
    }
    return { span, count, targeted, broad, contextual };
  });
}
