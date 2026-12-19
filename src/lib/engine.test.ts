import test from 'node:test';
import assert from 'node:assert/strict';
import { geoArea } from 'd3-geo';
import type { GeoPermissibleObjects } from 'd3-geo';
import eventsRaw from '../data/events.json';
import erasRaw from '../data/eras.json';
import sourcesRaw from '../data/sources.json';
import gapAuditRaw from '../data/gapAudit.json';
import subcontinentBase from '../data/boundaries/subcontinent_base.json';
import historicalEras from '../data/boundaries/historical_eras.json';
import { evaluatePublishGate, validateEventRecord } from './schema';
import {
  buildCoverageMatrix,
  computeMatrixSummary,
  computeSourceYields,
  evaluateGapAudit,
} from './completeness';
import {
  DEFAULT_FILTERS,
  buildShareableEventUrl,
  filterEvents,
  getBoundaryLayerForYear,
  getPublicEvents,
  parseEventIdFromSearch,
} from './filters';
import {
  buildCenturyHistogram,
  buildEventTypeBreakdown,
  buildPerpetratorBreakdown,
  buildRegionBreakdown,
} from './analytics';
import {
  CENTURY_SPANS,
  TIMELINE_MAX_YEAR,
  TIMELINE_MIN_YEAR,
  analyzeTimeWindow,
  computeCenturyQuickCounts,
  computeDensitySeries,
  getRecommendedBandwidth,
  packEventTimelinePoints,
} from './centuriesDensity';
import historicalRoutesRaw from '../data/historicalRoutes.json';
import heritageAndStoriesRaw from '../data/heritageAndStories.json';
import {
  buildRegionalImpactCards,
  buildRouteSvgPath,
  filterHistoricalRoutes,
  type HistoricalRoute,
} from './visualStories';
import { getPlateForEra, MINIATURE_PLATES } from './visualPlates';
import {
  filterTempleHeritageSites,
  getAllTempleHeritageSites,
  getFeaturedShowcaseHeritageSites,
  getHeritageTraditionCounts,
  getRelatedHeritageSitesForEvent,
} from './templeHeritage';
import type { HistoricalEra, HistoricalEvent, SourceEntry, GapAuditItem } from '../types/archive';

const events = eventsRaw as HistoricalEvent[];
const eras = erasRaw as HistoricalEra[];
const sources = sourcesRaw as SourceEntry[];
const auditItems = gapAuditRaw.audit_items as GapAuditItem[];

test('all records in events.json conform to strict HistoricalEventSchema', () => {
  assert.ok(events.length >= 20, 'Dataset must contain at least 20 sourced events');
  for (const ev of events) {
    const res = validateEventRecord(ev);
    assert.equal(
      res.success,
      true,
      `Event ${ev.id} failed validation: ${!res.success ? JSON.stringify(res.error.issues) : ''}`
    );
  }
});

test('anti-hallucination gate hides unverified records and requires primary + modern sources', () => {
  const publicEvents = getPublicEvents(events);
  const unverified = events.filter((e) => e.status === 'unverified');
  assert.ok(unverified.length >= 1, 'Dataset should contain an unverified CMS demonstration record');
  assert.equal(
    publicEvents.some((e) => e.status === 'unverified'),
    false,
    'Unverified records must never appear on the public map'
  );

  for (const ev of publicEvents) {
    assert.ok(ev.primary_sources.length >= 1, `${ev.id} missing primary source`);
    assert.ok(ev.modern_sources.length >= 1, `${ev.id} missing modern source`);
  }

  const badEvent: HistoricalEvent = {
    ...publicEvents[0],
    id: 'test-unsourced-event',
    primary_sources: [],
    status: 'published',
  };
  assert.equal(validateEventRecord(badEvent).success, false);
  const gate = evaluatePublishGate(badEvent);
  assert.equal(gate.allowed, false);
  assert.equal(gate.enforcedStatus, 'unverified');
});

test('completeness matrix has zero blank cells and accurate summary math', () => {
  const cells = buildCoverageMatrix(events, eras);
  assert.equal(cells.length, eras.length * 19 * 13);
  for (const cell of cells) {
    assert.ok(
      cell.status === 'filled' || cell.status === 'no_source_found',
      'Every matrix cell must be filled or no_source_found'
    );
    if (cell.status === 'filled') {
      assert.ok(cell.eventIds.length > 0);
    } else {
      assert.equal(cell.eventIds.length, 0);
    }
  }
  const summary = computeMatrixSummary(cells, events, eras);
  assert.equal(summary.filledCells + summary.noSourceFoundCells, summary.totalCells);
  assert.ok(summary.filledCells > 30, 'Expected substantial matrix coverage across eras');
});

test('gap audit confirms all mandated milestone events are present and published', () => {
  const results = evaluateGapAudit(events, auditItems);
  assert.ok(results.length >= 12);
  for (const r of results) {
    assert.equal(
      r.verified,
      true,
      `Gap audit item failed: ${r.item.expected_event_name} (${r.item.matched_event_ids.join(', ')})`
    );
  }
});

test('source mining yield maps sources to published events and flags Chach Nama partly legendary', () => {
  const yields = computeSourceYields(events, sources);
  const chach = yields.find((y) => y.source.id === 'chach-nama');
  assert.ok(chach);
  assert.equal(chach.source.reliability, 'partly_legendary');
  assert.ok(chach.count >= 1);

  const nonZeroSources = yields.filter((y) => y.count > 0);
  assert.ok(nonZeroSources.length >= 25, 'Expected broad source coverage across mined chronicles');
});

test('filters, year slider boundaries, and shareable event URLs work accurately', () => {
  const crownEvents = filterEvents(events, {
    ...DEFAULT_FILTERS,
    era: 'british-crown',
  });
  assert.ok(crownEvents.length >= 4);
  assert.ok(crownEvents.every((e) => e.era === 'british-crown'));

  const upTo1500 = filterEvents(events, {
    ...DEFAULT_FILTERS,
    filterByYear: true,
    yearCeiling: 1500,
  });
  assert.ok(upTo1500.every((e) => e.date_start <= 1500));

  const withoutContextual = filterEvents(events, {
    ...DEFAULT_FILTERS,
    includeContextual: false,
  });
  assert.equal(withoutContextual.some((e) => e.is_contextual), false);

  assert.equal(getBoundaryLayerForYear(1026).layerId, 'era_700_1192');
  assert.equal(getBoundaryLayerForYear(1398).layerId, 'era_1192_1526');
  assert.equal(getBoundaryLayerForYear(1669).layerId, 'era_1526_1707');
  assert.equal(getBoundaryLayerForYear(1857).layerId, 'era_1757_1857');
  assert.equal(getBoundaryLayerForYear(1919).layerId, 'era_1858_1947');
  assert.equal(getBoundaryLayerForYear(1990).layerId, 'era_1947_2025');

  const shareUrl = buildShareableEventUrl('https://bharat-atlas.example/', 'somnath-1026');
  assert.equal(parseEventIdFromSearch(new URL(shareUrl).search), 'somnath-1026');
});

test('all GeoJSON Polygon and MultiPolygon features have valid D3-geo clockwise spherical winding', () => {
  for (const feat of subcontinentBase.features) {
    if (feat.geometry.type === 'Polygon' || feat.geometry.type === 'MultiPolygon') {
      const area = geoArea(feat as unknown as GeoPermissibleObjects);
      assert.ok(
        area > 0 && area < 1.0,
        `Base geometry ${feat.properties.id} has inverted/invalid spherical area: ${area}`
      );
    }
  }
  for (const feat of historicalEras.features) {
    if (feat.geometry.type === 'Polygon') {
      const area = geoArea(feat as unknown as GeoPermissibleObjects);
      assert.ok(
        area > 0 && area < 1.0,
        `Era polygon ${feat.properties.layer_id} (${feat.properties.polity}) has inverted/invalid spherical area: ${area}`
      );
    }
  }
});

test('analytics engine computes accurate century histogram and breakdowns', () => {
  const pub = getPublicEvents(events);
  const histogram = buildCenturyHistogram(pub);
  assert.equal(histogram.length, 14, 'Should cover 8th c. (700) through 21st c. (2000)');
  const totalFromBuckets = histogram.reduce((sum, b) => sum + b.total, 0);
  assert.equal(totalFromBuckets, pub.length);

  const forms = buildEventTypeBreakdown(pub);
  assert.ok(forms.length >= 10);
  assert.ok(forms[0].count >= forms[forms.length - 1].count);

  const actors = buildPerpetratorBreakdown(pub);
  assert.ok(actors.length >= 8);

  const regions = buildRegionBreakdown(pub);
  assert.ok(regions.length >= 8);
});

test('centuriesDensity engine computes valid KDE curves, century zoom distributions, and non-overlapping rug lanes', () => {
  const pub = getPublicEvents(events);
  const bw = getRecommendedBandwidth(TIMELINE_MIN_YEAR, TIMELINE_MAX_YEAR, 'adaptive');
  assert.ok(bw >= 10 && bw <= 40);

  const series = computeDensitySeries(pub, TIMELINE_MIN_YEAR, TIMELINE_MAX_YEAR, bw, 180);
  assert.equal(series.length, 180);
  assert.equal(Math.round(series[0].year), TIMELINE_MIN_YEAR);
  assert.equal(Math.round(series[series.length - 1].year), TIMELINE_MAX_YEAR);

  // Scope densities and family densities must sum cleanly to total density
  for (const pt of series) {
    assert.ok(pt.total >= 0);
    const scopeSum = pt.targeted + pt.broad + pt.contextual;
    assert.ok(
      Math.abs(pt.total - scopeSum) < 1e-6,
      `Scope density mismatch at ${pt.year}: total=${pt.total}, sum=${scopeSum}`
    );
    const familySum = Object.values(pt.families).reduce((acc, v) => acc + v, 0);
    assert.ok(
      Math.abs(pt.total - familySum) < 1e-6,
      `Family density mismatch at ${pt.year}: total=${pt.total}, sum=${familySum}`
    );
  }

  // Zoom into 20th century (1900–1999) and verify event type distribution
  const c20Series = computeDensitySeries(pub, 1900, 1999, 8, 100);
  const c20Analysis = analyzeTimeWindow(pub, 1900, 1999, c20Series, 'en');
  assert.ok(c20Analysis.matchingEvents.length >= 8, 'Expected >=8 documented 20th-century records');
  assert.ok(c20Analysis.eventTypeDistribution.length >= 5);
  assert.ok(c20Analysis.dominantType !== null);
  assert.ok(c20Analysis.peakYear !== null && c20Analysis.peakYear >= 1900 && c20Analysis.peakYear <= 1999);
  for (const row of c20Analysis.eventTypeDistribution) {
    assert.ok(row.shareOfWindowEventsPct > 0 && row.shareOfWindowEventsPct <= 100);
  }

  // Century quick counts must cover all 14 centuries
  const quickCounts = computeCenturyQuickCounts(pub);
  assert.equal(quickCounts.length, CENTURY_SPANS.length);
  assert.equal(quickCounts.length, 14);

  // Beeswarm lane packer must place every event within valid lanes [0..2]
  const packed = packEventTimelinePoints(
    c20Analysis.matchingEvents,
    (yr) => ((yr - 1900) / 99) * 800,
    15,
    3
  );
  assert.equal(packed.length, c20Analysis.matchingEvents.length);
  for (const p of packed) {
    assert.ok(p.lane >= 0 && p.lane < 3);
  }
});

test('visualStories routes, regional impact cards, miniature plates, and JSON referential integrity are valid', () => {
  const pub = getPublicEvents(events);
  const pubIds = new Set(pub.map((e) => e.id));
  const eraIds = new Set(eras.map((e) => e.id));
  const routes = historicalRoutesRaw as HistoricalRoute[];

  assert.ok(routes.length >= 8, 'Expected at least 8 historical campaign & exodus routes');
  for (const r of routes) {
    assert.ok(
      pubIds.has(r.linked_event_id),
      `Route ${r.id} references unknown or unpublished event ID: ${r.linked_event_id}`
    );
    assert.ok(r.waypoints.length >= 2, `Route ${r.id} must have >= 2 waypoints`);
    const geom = buildRouteSvgPath(r, ([lng, lat]) => [lng * 10, lat * 10]);
    assert.ok(geom && geom.svgPath.startsWith('M '), `Route ${r.id} failed to produce a valid SVG path`);
  }

  // Filtering routes by category and year ceiling
  const campaignsOnly = filterHistoricalRoutes(routes, 2025, false, 'campaign');
  const exodusOnly = filterHistoricalRoutes(routes, 2025, false, 'exodus');
  assert.ok(campaignsOnly.length >= 4);
  assert.ok(exodusOnly.length >= 3);
  assert.equal(campaignsOnly.length + exodusOnly.length, routes.length);

  const upTo1400 = filterHistoricalRoutes(routes, 1400, true, 'all');
  assert.ok(upTo1400.every((r) => r.start_year <= 1400));

  // Verify guided story chapters and heritage sites link exclusively to published event IDs & valid eras
  assert.equal(heritageAndStoriesRaw.guided_chapters.length, 6);
  for (const ch of heritageAndStoriesRaw.guided_chapters) {
    assert.ok(eraIds.has(ch.focus_era_id), `Chapter ${ch.id} references invalid era ID: ${ch.focus_era_id}`);
    assert.ok(ch.linked_event_ids.length >= 2);
    for (const id of ch.linked_event_ids) {
      assert.ok(pubIds.has(id), `Chapter ${ch.id} references invalid event ID: ${id}`);
    }
  }

  assert.equal(heritageAndStoriesRaw.heritage_sites.length, 8);
  for (const site of heritageAndStoriesRaw.heritage_sites) {
    assert.ok(site.linked_event_ids.length >= 1);
    for (const id of site.linked_event_ids) {
      assert.ok(pubIds.has(id), `Heritage site ${site.id} references invalid event ID: ${id}`);
    }
  }

  // Every era resolves cleanly to a bespoke generated miniature plate
  for (const era of eras) {
    const plate = getPlateForEra(era.id);
    assert.ok(plate.src.startsWith('/src/assets/images/'), `Invalid plate src for ${era.id}`);
  }
  assert.equal(Object.keys(MINIATURE_PLATES).length, 6);

  // Regional impact cards aggregate cleanly
  const cards = buildRegionalImpactCards(pub, 'en');
  assert.ok(cards.length >= 8, 'Expected at least 8 regional impact profiles');
  const sumEvents = cards.reduce((sum, c) => sum + c.eventCount, 0);
  assert.equal(sumEvents, pub.length);
  for (const card of cards) {
    assert.ok(card.eventCount >= 1);
    assert.ok(card.featuredEventId && pubIds.has(card.featuredEventId));
  }
});

test('templeHeritage module provides 8 unique high-res architectural sites with cultural context, filtering, and event linking', () => {
  const sites = getAllTempleHeritageSites();
  assert.equal(sites.length, 8);
  const featured = getFeaturedShowcaseHeritageSites();
  assert.equal(featured.length, 4, 'Atlas Temple Heritage showcase must resolve all 4 featured sites');

  const uniqueImages = new Set<string>();
  const uniquePlateCodes = new Set<string>();
  for (const site of sites) {
    assert.ok(site.image_src.startsWith('/src/assets/images/') && site.image_src.endsWith('.jpg'));
    assert.ok(site.cultural_context.length > 60, `Site ${site.id} needs rich cultural context`);
    assert.ok(site.dynasty_patronage.length > 5);
    assert.ok(site.scholarly_citation.length > 10);
    uniqueImages.add(site.image_src);
    uniquePlateCodes.add(site.plate_code);
  }
  assert.equal(uniqueImages.size, 8, 'Every temple heritage site should have its own unique high-res plate');
  assert.equal(uniquePlateCodes.size, 8, 'Every temple heritage site should have a unique plate_code');

  const tradCounts = getHeritageTraditionCounts(sites);
  assert.ok(tradCounts.length >= 6);
  const nagaraSites = filterTempleHeritageSites(sites, 'Nagara');
  assert.equal(nagaraSites.length, 3);

  const kashmirSearch = filterTempleHeritageSites(sites, 'all', 'Lalitaditya');
  assert.equal(kashmirSearch.length, 1);
  assert.equal(kashmirSearch[0].id, 'heritage-martand');

  const somnathRelated = getRelatedHeritageSitesForEvent('somnath-1026');
  assert.equal(somnathRelated.length, 1);
  assert.equal(somnathRelated[0].id, 'heritage-somnath');

  const kashiMathuraRelated = getRelatedHeritageSitesForEvent('aurangzeb-kashi-mathura-1669');
  assert.equal(kashiMathuraRelated.length, 2);
});
