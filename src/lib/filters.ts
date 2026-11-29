import type { FilterState, HistoricalEvent } from '../types/archive';

export const DEFAULT_FILTERS: FilterState = {
  era: 'all',
  region: 'all',
  type: 'all',
  perpetratorCategory: 'all',
  confidence: 'all',
  targetScope: 'all',
  search: '',
  includeContextual: true,
  yearCeiling: 2025,
  filterByYear: false,
};

/**
 * Anti-Hallucination Public Gate:
 * Only records with status === 'published' AND at least one primary + one modern source
 * may ever appear on the public map or public database.
 */
export function getPublicEvents(events: HistoricalEvent[]): HistoricalEvent[] {
  return events.filter(
    (ev) =>
      ev.status === 'published' &&
      ev.primary_sources.length >= 1 &&
      ev.modern_sources.length >= 1
  );
}

export function filterEvents(
  events: HistoricalEvent[],
  filters: FilterState
): HistoricalEvent[] {
  const publicOnly = getPublicEvents(events);
  const query = filters.search.trim().toLowerCase();

  return publicOnly
    .filter((ev) => {
      if (!filters.includeContextual && ev.is_contextual) return false;
      if (filters.era !== 'all' && ev.era !== filters.era) return false;
      if (filters.region !== 'all' && ev.region !== filters.region) return false;
      if (filters.type !== 'all' && !ev.type.includes(filters.type as never)) return false;
      if (
        filters.perpetratorCategory !== 'all' &&
        ev.perpetrator_category !== filters.perpetratorCategory
      ) {
        return false;
      }
      if (filters.confidence !== 'all' && ev.confidence !== filters.confidence) return false;
      if (filters.targetScope !== 'all' && ev.target_scope !== filters.targetScope) return false;
      if (filters.filterByYear && ev.date_start > filters.yearCeiling) return false;

      if (query) {
        const haystack = [
          ev.title,
          ev.title_hi,
          ev.place,
          ev.perpetrator,
          ev.victims,
          ev.summary,
          ev.date_display,
          ...ev.primary_sources.map((s) => s.citation),
          ...ev.modern_sources.map((s) => s.citation),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }

      return true;
    })
    .sort((a, b) => a.date_start - b.date_start);
}

export function getBoundaryLayerForYear(year: number): {
  layerId: string;
  eraCaption: string;
  sourceLabel: string;
} {
  if (year < 1192) {
    return {
      layerId: 'era_700_1192',
      eraCaption: '700–1192 CE: Umayyad Sindh, Ghaznavid Frontier & Regional Indian Dynasties',
      sourceLabel: 'Approximate — Schwartzberg, Historical Atlas of South Asia (Plates IV.2–IV.3)',
    };
  }
  if (year < 1526) {
    return {
      layerId: 'era_1192_1526',
      eraCaption: '1192–1526 CE: Delhi & Regional Sultanates alongside Vijayanagara',
      sourceLabel: 'Approximate — Schwartzberg, Historical Atlas of South Asia (Plates V.1–V.3)',
    };
  }
  if (year < 1757) {
    return {
      layerId: 'era_1526_1707',
      eraCaption: '1526–1756 CE: Mughal Imperial Extent, Portuguese Goa & Maratha Rise',
      sourceLabel: 'Approximate — Schwartzberg, Historical Atlas of South Asia (Plate VI.2)',
    };
  }
  if (year < 1858) {
    return {
      layerId: 'era_1757_1857',
      eraCaption: '1757–1857 CE: British East India Company Presidencies & Princely Spheres',
      sourceLabel: 'Approximate — Schwartzberg, Historical Atlas of South Asia (Plate VII.2)',
    };
  }
  if (year < 1947) {
    return {
      layerId: 'era_1858_1947',
      eraCaption: '1858–1947 CE: British Indian Empire (Provinces & Princely States)',
      sourceLabel: 'Approximate — Schwartzberg, Historical Atlas of South Asia (Plate VII.3)',
    };
  }
  return {
    layerId: 'era_1947_2025',
    eraCaption: '1947–2025 CE: Republic of India (Survey of India Official External Boundaries)',
    sourceLabel: 'Official External Boundary — Survey of India (incl. full J&K, Ladakh & Arunachal Pradesh)',
  };
}

export function buildShareableEventUrl(baseUrl: string, eventId: string): string {
  try {
    const url = new URL(baseUrl);
    url.searchParams.set('event', eventId);
    return url.toString();
  } catch {
    return `?event=${encodeURIComponent(eventId)}`;
  }
}

export function parseEventIdFromSearch(search: string): string | null {
  const params = new URLSearchParams(search);
  const val = params.get('event');
  return val && val.trim().length > 0 ? val.trim() : null;
}
