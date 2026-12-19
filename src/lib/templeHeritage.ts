import heritageAndStoriesRaw from '../data/heritageAndStories.json';
import type { HistoricalEvent } from '../types/archive';
import type { MiniaturePlateKey } from './visualPlates';
import type { TempleElevationType } from '../components/ArchivalIllustrations';

export interface TempleHeritageSite {
  id: string;
  plate_code: string;
  site_name: string;
  site_name_hi: string;
  region: string;
  architectural_style: string;
  tradition_category: string;
  period_built: string;
  dynasty_patronage: string;
  plate_key: MiniaturePlateKey;
  image_src: string;
  image_alt: string;
  svg_elevation: TempleElevationType;
  cultural_context: string;
  architectural_notes: string;
  historical_trajectory: string;
  scholarly_citation: string;
  linked_event_ids: string[];
}

export interface TraditionCount {
  tradition: string;
  count: number;
}

const ALL_HERITAGE_SITES: TempleHeritageSite[] =
  heritageAndStoriesRaw.heritage_sites as TempleHeritageSite[];

export const FEATURED_SHOWCASE_SITE_IDS = [
  'heritage-somnath',
  'heritage-martand',
  'heritage-nalanda',
  'heritage-dravida-endowments',
] as const;

export function getAllTempleHeritageSites(): TempleHeritageSite[] {
  return ALL_HERITAGE_SITES;
}

export function getFeaturedShowcaseHeritageSites(): TempleHeritageSite[] {
  return FEATURED_SHOWCASE_SITE_IDS.map((id) =>
    ALL_HERITAGE_SITES.find((site) => site.id === id)
  ).filter((site): site is TempleHeritageSite => Boolean(site));
}

export function getHeritageSiteById(siteId: string): TempleHeritageSite | undefined {
  return ALL_HERITAGE_SITES.find((site) => site.id === siteId);
}

/**
 * Computes exact record counts for each architectural tradition present in the gallery.
 */
export function getHeritageTraditionCounts(sites: TempleHeritageSite[]): TraditionCount[] {
  const counts = new Map<string, number>();
  for (const site of sites) {
    counts.set(site.tradition_category, (counts.get(site.tradition_category) ?? 0) + 1);
  }
  return Array.from(counts.entries()).map(([tradition, count]) => ({
    tradition,
    count,
  }));
}

/**
 * Filters architectural heritage sites by architectural tradition and optional free-text search
 * across site name, region, style, dynasty patronage, cultural context, and scholarly citations.
 */
export function filterTempleHeritageSites(
  sites: TempleHeritageSite[],
  tradition: string,
  searchQuery = ''
): TempleHeritageSite[] {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  return sites.filter((site) => {
    if (tradition !== 'all' && site.tradition_category !== tradition) {
      return false;
    }
    if (!normalizedQuery) return true;

    const haystack = [
      site.site_name,
      site.site_name_hi,
      site.region,
      site.architectural_style,
      site.tradition_category,
      site.dynasty_patronage,
      site.cultural_context,
      site.architectural_notes,
      site.historical_trajectory,
      site.scholarly_citation,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

/**
 * Returns all landmark architectural heritage sites cross-referenced to a given archive event ID.
 */
export function getRelatedHeritageSitesForEvent(eventId: string): TempleHeritageSite[] {
  return ALL_HERITAGE_SITES.filter((site) => site.linked_event_ids.includes(eventId));
}

/**
 * Resolves published HistoricalEvent records linked to a TempleHeritageSite.
 */
export function resolveLinkedEventsForSite(
  site: TempleHeritageSite,
  events: HistoricalEvent[]
): HistoricalEvent[] {
  return site.linked_event_ids
    .map((id) => events.find((e) => e.id === id))
    .filter((e): e is HistoricalEvent => Boolean(e));
}
