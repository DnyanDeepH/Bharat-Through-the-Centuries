import { CORE_EVENT_TYPES, REGIONS } from './constants';
import type {
  EventTypeId,
  GapAuditItem,
  HistoricalEra,
  HistoricalEvent,
  MatrixCell,
  RegionId,
  SourceEntry,
} from '../types/archive';

export interface MatrixSummary {
  totalCells: number;
  filledCells: number;
  noSourceFoundCells: number;
  completionPercent: number;
  byEra: {
    eraId: string;
    eraName: string;
    total: number;
    filled: number;
    percent: number;
    eventCount: number;
  }[];
  byRegion: {
    regionId: RegionId;
    filled: number;
    total: number;
    eventCount: number;
  }[];
}

export interface SourceYieldRow {
  source: SourceEntry;
  yieldedEventIds: string[];
  yieldedTitles: string[];
  count: number;
}

export interface GapAuditEvaluation {
  item: GapAuditItem;
  verified: boolean;
  foundCount: number;
}

/**
 * Completeness Engine:
 * Builds an exhaustive Era x Region x EventType matrix.
 * Every cell is strictly either 'filled' (with published sourced event IDs)
 * or 'no_source_found' — never left blank or omitted.
 */
export function buildCoverageMatrix(
  events: HistoricalEvent[],
  eras: HistoricalEra[]
): MatrixCell[] {
  const publishedEvents = events.filter((e) => e.status === 'published');
  const index = new Map<string, string[]>();

  for (const ev of publishedEvents) {
    for (const evType of ev.type) {
      const key = `${ev.era}::${ev.region}::${evType}`;
      const existing = index.get(key) ?? [];
      existing.push(ev.id);
      index.set(key, existing);
    }
  }

  const cells: MatrixCell[] = [];
  for (const era of eras) {
    for (const region of REGIONS) {
      for (const evType of CORE_EVENT_TYPES) {
        const key = `${era.id}::${region.id}::${evType.id}`;
        const ids = index.get(key) ?? [];
        cells.push({
          era: era.id,
          region: region.id,
          eventType: evType.id,
          status: ids.length > 0 ? 'filled' : 'no_source_found',
          eventIds: ids,
        });
      }
    }
  }

  return cells;
}

export function computeMatrixSummary(
  cells: MatrixCell[],
  events: HistoricalEvent[],
  eras: HistoricalEra[]
): MatrixSummary {
  const published = events.filter((e) => e.status === 'published');
  const totalCells = cells.length;
  const filledCells = cells.filter((c) => c.status === 'filled').length;
  const noSourceFoundCells = totalCells - filledCells;
  const completionPercent =
    totalCells > 0 ? Number(((filledCells / totalCells) * 100).toFixed(1)) : 0;

  const byEra = eras.map((era) => {
    const eraCells = cells.filter((c) => c.era === era.id);
    const eraFilled = eraCells.filter((c) => c.status === 'filled').length;
    const eraEventCount = published.filter((e) => e.era === era.id).length;
    return {
      eraId: era.id,
      eraName: era.name,
      total: eraCells.length,
      filled: eraFilled,
      percent: eraCells.length > 0 ? Number(((eraFilled / eraCells.length) * 100).toFixed(1)) : 0,
      eventCount: eraEventCount,
    };
  });

  const byRegion = REGIONS.map((region) => {
    const regionCells = cells.filter((c) => c.region === region.id);
    const regionFilled = regionCells.filter((c) => c.status === 'filled').length;
    const regionEventCount = published.filter((e) => e.region === region.id).length;
    return {
      regionId: region.id,
      filled: regionFilled,
      total: regionCells.length,
      eventCount: regionEventCount,
    };
  });

  return {
    totalCells,
    filledCells,
    noSourceFoundCells,
    completionPercent,
    byEra,
    byRegion,
  };
}

export function getRegionTypeSlice(
  cells: MatrixCell[],
  eraId: string
): Map<string, MatrixCell> {
  const map = new Map<string, MatrixCell>();
  for (const cell of cells) {
    if (cell.era === eraId) {
      map.set(`${cell.region}::${cell.eventType}`, cell);
    }
  }
  return map;
}

export function computeSourceYields(
  events: HistoricalEvent[],
  sources: SourceEntry[]
): SourceYieldRow[] {
  const published = events.filter((e) => e.status === 'published');
  return sources.map((source) => {
    const matched = published.filter(
      (ev) =>
        ev.primary_sources.some((ps) => ps.source_id === source.id) ||
        ev.modern_sources.some((ms) => ms.source_id === source.id)
    );
    return {
      source,
      yieldedEventIds: matched.map((m) => m.id),
      yieldedTitles: matched.map((m) => m.title),
      count: matched.length,
    };
  });
}

export function evaluateGapAudit(
  events: HistoricalEvent[],
  auditItems: GapAuditItem[]
): GapAuditEvaluation[] {
  const publishedIds = new Set(
    events.filter((e) => e.status === 'published').map((e) => e.id)
  );
  return auditItems.map((item) => {
    const found = item.matched_event_ids.filter((id) => publishedIds.has(id));
    return {
      item,
      verified: found.length === item.matched_event_ids.length && found.length > 0,
      foundCount: found.length,
    };
  });
}

export function getEventTypesForMatrix(): EventTypeId[] {
  return CORE_EVENT_TYPES.map((t) => t.id);
}
