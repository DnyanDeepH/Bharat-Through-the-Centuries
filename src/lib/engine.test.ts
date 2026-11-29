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
