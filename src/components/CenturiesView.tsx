import { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import {
  Activity,
  ArrowRight,
  Layers,
  Map as MapIcon,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { EventTypeId, HistoricalEra, HistoricalEvent, Language } from '../types/archive';
import {
  CENTURY_SPANS,
  EVENT_TYPE_FAMILIES,
  TIMELINE_MAX_YEAR,
  TIMELINE_MIN_YEAR,
  analyzeTimeWindow,
  computeCenturyQuickCounts,
  computeDensitySeries,
  getRecommendedBandwidth,
  packEventTimelinePoints,
  type DensityBandwidthMode,
  type DensityPoint,
  type EventTypeFamilyId,
} from '../lib/centuriesDensity';
import { formatCasualtyRange, getRegionLabel } from '../lib/constants';

interface CenturiesViewProps {
  events: HistoricalEvent[];
  eras: HistoricalEra[];
  lang: Language;
  activeTypeFilter: string;
  onSelectEvent: (event: HistoricalEvent) => void;
  onSelectType: (typeId: EventTypeId | 'all') => void;
  onInspectWindowOnMap?: (endYear: number) => void;
  onOpenFullCenturiesView?: () => void;
  compact?: boolean;
}

const CHART_WIDTH = 980;
const CHART_HEIGHT = 350;
const MARGIN = { top: 34, right: 26, bottom: 72, left: 54 };
const PLOT_WIDTH = CHART_WIDTH - MARGIN.left - MARGIN.right;
const PLOT_HEIGHT = CHART_HEIGHT - MARGIN.top - MARGIN.bottom;
const CURVE_HEIGHT = PLOT_HEIGHT - 44; // Reserve bottom 44px inside plot for non-overlapping event rug lanes

const OVERVIEW_HEIGHT = 58;
const OVERVIEW_MARGIN = { top: 8, right: 26, bottom: 20, left: 54 };
const OVERVIEW_PLOT_HEIGHT = OVERVIEW_HEIGHT - OVERVIEW_MARGIN.top - OVERVIEW_MARGIN.bottom;

type CurveMode = 'scope_density' | 'stacked_types';

export function CenturiesView({
  events,
  eras,
  lang,
  activeTypeFilter,
  onSelectEvent,
  onSelectType,
  onInspectWindowOnMap,
  onOpenFullCenturiesView,
  compact = false,
}: CenturiesViewProps) {
  const [domain, setDomain] = useState<[number, number]>([TIMELINE_MIN_YEAR, TIMELINE_MAX_YEAR]);
  const [curveMode, setCurveMode] = useState<CurveMode>('scope_density');
  const [bandwidthMode, setBandwidthMode] = useState<DensityBandwidthMode>('adaptive');
  const [activeCenturyIndex, setActiveCenturyIndex] = useState<number | null>(null);
  const [hoveredYear, setHoveredYear] = useState<number | null>(null);
  const [hoveredEventId, setHoveredEventId] = useState<string | null>(null);
  const [highlightedFamily, setHighlightedFamily] = useState<EventTypeFamilyId | null>(null);

  const zoomOverlayRef = useRef<SVGRectElement | null>(null);
  const brushGroupRef = useRef<SVGGElement | null>(null);
  const zoomBehaviorRef = useRef<d3.ZoomBehavior<SVGRectElement, unknown> | null>(null);
  const brushBehaviorRef = useRef<d3.BrushBehavior<unknown> | null>(null);
  const syncingRef = useRef(false);

  // Base full-span linear scale (700 -> 2025)
  const baseXScale = useMemo(
    () => d3.scaleLinear().domain([TIMELINE_MIN_YEAR, TIMELINE_MAX_YEAR]).range([0, PLOT_WIDTH]),
    []
  );

  // Current zoomed linear scale
  const xScale = useMemo(
    () => d3.scaleLinear().domain(domain).range([0, PLOT_WIDTH]),
    [domain]
  );

  const isZoomed =
    Math.round(domain[0]) > TIMELINE_MIN_YEAR || Math.round(domain[1]) < TIMELINE_MAX_YEAR;

  const activeBandwidth = useMemo(
    () => getRecommendedBandwidth(domain[0], domain[1], bandwidthMode),
    [domain, bandwidthMode]
  );

  // Main zoomed density series (re-evaluated smoothly at high resolution over active domain)
  const densitySeries = useMemo(
    () => computeDensitySeries(events, domain[0], domain[1], activeBandwidth, 220),
    [events, domain, activeBandwidth]
  );

  // Fixed full-span density series for the bottom overview context brush
  const overviewSeries = useMemo(
    () => computeDensitySeries(events, TIMELINE_MIN_YEAR, TIMELINE_MAX_YEAR, 30, 160),
    [events]
  );

  // Windowed statistics & exact event-type distribution for [domain[0], domain[1]]
  const windowAnalysis = useMemo(
    () => analyzeTimeWindow(events, domain[0], domain[1], densitySeries, lang),
    [events, domain, densitySeries, lang]
  );

  // Per-century quick counts for the 14-century selector strip
  const centuryQuickCounts = useMemo(() => computeCenturyQuickCounts(events), [events]);

  // Stacked family series via d3.stack()
  const stackedFamilies = useMemo(() => {
    const familyKeys = EVENT_TYPE_FAMILIES.map((f) => f.id);
    const stackGen = d3
      .stack<DensityPoint, EventTypeFamilyId>()
      .keys(familyKeys)
      .value((d, key) => d.families[key] ?? 0)
      .order(d3.stackOrderNone)
      .offset(d3.stackOffsetNone);
    return stackGen(densitySeries);
  }, [densitySeries]);

  // Y scales for main curve & overview context
  const yMax = useMemo(() => {
    if (curveMode === 'stacked_types') {
      const stackTop = d3.max(stackedFamilies, (layer) => d3.max(layer, (d) => d[1])) ?? 1;
      return Math.max(0.8, stackTop * 1.14);
    }
    const maxTotal = d3.max(densitySeries, (d) => d.total) ?? 1;
    return Math.max(0.8, maxTotal * 1.14);
  }, [curveMode, densitySeries, stackedFamilies]);

  const yScale = useMemo(() => d3.scaleLinear().domain([0, yMax]).range([CURVE_HEIGHT, 0]), [yMax]);

  const overviewYMax = useMemo(
    () => Math.max(0.8, (d3.max(overviewSeries, (d) => d.total) ?? 1) * 1.1),
    [overviewSeries]
  );

  const overviewYScale = useMemo(
    () => d3.scaleLinear().domain([0, overviewYMax]).range([OVERVIEW_PLOT_HEIGHT, 0]),
    [overviewYMax]
  );

  // D3 Area & Line generators (MonotoneX prevents overshoot below zero)
  const totalAreaPath = useMemo(() => {
    const gen = d3
      .area<DensityPoint>()
      .x((d) => xScale(d.year))
      .y0(CURVE_HEIGHT)
      .y1((d) => yScale(d.total))
      .curve(d3.curveMonotoneX);
    return gen(densitySeries) ?? '';
  }, [densitySeries, xScale, yScale]);

  const totalLinePath = useMemo(() => {
    const gen = d3
      .line<DensityPoint>()
      .x((d) => xScale(d.year))
      .y((d) => yScale(d.total))
      .curve(d3.curveMonotoneX);
    return gen(densitySeries) ?? '';
  }, [densitySeries, xScale, yScale]);

  const targetedAreaPath = useMemo(() => {
    const gen = d3
      .area<DensityPoint>()
      .x((d) => xScale(d.year))
      .y0(CURVE_HEIGHT)
      .y1((d) => yScale(d.targeted))
      .curve(d3.curveMonotoneX);
    return gen(densitySeries) ?? '';
  }, [densitySeries, xScale, yScale]);

  const targetedLinePath = useMemo(() => {
    const gen = d3
      .line<DensityPoint>()
      .x((d) => xScale(d.year))
      .y((d) => yScale(d.targeted))
      .curve(d3.curveMonotoneX);
    return gen(densitySeries) ?? '';
  }, [densitySeries, xScale, yScale]);

  const broadLinePath = useMemo(() => {
    const gen = d3
      .line<DensityPoint>()
      .x((d) => xScale(d.year))
      .y((d) => yScale(d.broad))
      .curve(d3.curveMonotoneX);
    return gen(densitySeries) ?? '';
  }, [densitySeries, xScale, yScale]);

  const contextualLinePath = useMemo(() => {
    const gen = d3
      .line<DensityPoint>()
      .x((d) => xScale(d.year))
      .y((d) => yScale(d.contextual))
      .curve(d3.curveMonotoneX);
    return gen(densitySeries) ?? '';
  }, [densitySeries, xScale, yScale]);

  const stackedPaths = useMemo(() => {
    const gen = d3
      .area<d3.SeriesPoint<DensityPoint>>()
      .x((d) => xScale(d.data.year))
      .y0((d) => yScale(d[0]))
      .y1((d) => yScale(d[1]))
      .curve(d3.curveMonotoneX);

    return stackedFamilies.map((layer) => {
      const meta = EVENT_TYPE_FAMILIES.find((f) => f.id === layer.key)!;
      return {
        key: layer.key,
        meta,
        path: gen(layer) ?? '',
      };
    });
  }, [stackedFamilies, xScale, yScale]);

  const overviewAreaPath = useMemo(() => {
    const gen = d3
      .area<DensityPoint>()
      .x((d) => baseXScale(d.year))
      .y0(OVERVIEW_PLOT_HEIGHT)
      .y1((d) => overviewYScale(d.total))
      .curve(d3.curveMonotoneX);
    return gen(overviewSeries) ?? '';
  }, [overviewSeries, baseXScale, overviewYScale]);

  // Helper: programmatically apply a target year domain [start, end] to both D3 zoom and brush
  const applyDomain = (nextStart: number, nextEnd: number, centuryIdx: number | null = null) => {
    const clampedStart = Math.max(TIMELINE_MIN_YEAR, Math.min(TIMELINE_MAX_YEAR - 30, nextStart));
    const clampedEnd = Math.max(clampedStart + 30, Math.min(TIMELINE_MAX_YEAR, nextEnd));

    setDomain([clampedStart, clampedEnd]);
    setActiveCenturyIndex(centuryIdx);

    // Sync D3 zoom transform to match [clampedStart, clampedEnd]
    if (zoomOverlayRef.current && zoomBehaviorRef.current) {
      const fullSpan = TIMELINE_MAX_YEAR - TIMELINE_MIN_YEAR;
      const targetSpan = clampedEnd - clampedStart;
      const k = Math.max(1, Math.min(22, fullSpan / targetSpan));
      const tx = -baseXScale(clampedStart) * k;
      syncingRef.current = true;
      d3.select(zoomOverlayRef.current).call(
        zoomBehaviorRef.current.transform,
        d3.zoomIdentity.translate(tx, 0).scale(k)
      );
      syncingRef.current = false;
    }

    // Sync D3 overview brush selection
    if (brushGroupRef.current && brushBehaviorRef.current) {
      const x0 = baseXScale(clampedStart);
      const x1 = baseXScale(clampedEnd);
      syncingRef.current = true;
      d3.select(brushGroupRef.current).call(brushBehaviorRef.current.move, [x0, x1]);
      syncingRef.current = false;
    }
  };

  // Mount D3 Zoom behavior on the main plot overlay rect
  useEffect(() => {
    const overlay = zoomOverlayRef.current;
    if (!overlay) return;

    const zoom = d3
      .zoom<SVGRectElement, unknown>()
      .scaleExtent([1, 22])
      .translateExtent([
        [0, 0],
        [PLOT_WIDTH, PLOT_HEIGHT],
      ])
      .extent([
        [0, 0],
        [PLOT_WIDTH, PLOT_HEIGHT],
      ])
      .on('zoom', (event: d3.D3ZoomEvent<SVGRectElement, unknown>) => {
        if (syncingRef.current) return;
        const rescaled = event.transform.rescaleX(baseXScale);
        const [d0, d1] = rescaled.domain();
        const clamped0 = Math.max(TIMELINE_MIN_YEAR, d0);
        const clamped1 = Math.min(TIMELINE_MAX_YEAR, d1);
        setDomain([clamped0, clamped1]);
        setActiveCenturyIndex(null);

        if (brushGroupRef.current && brushBehaviorRef.current) {
          syncingRef.current = true;
          d3.select(brushGroupRef.current).call(brushBehaviorRef.current.move, [
            baseXScale(clamped0),
            baseXScale(clamped1),
          ]);
          syncingRef.current = false;
        }
      });

    zoomBehaviorRef.current = zoom;
    d3.select(overlay).call(zoom);

    return () => {
      d3.select(overlay).on('.zoom', null);
    };
  }, [baseXScale]);

  // Mount D3 BrushX behavior on the overview mini-map
  useEffect(() => {
    const brushEl = brushGroupRef.current;
    if (!brushEl) return;

    const brush = d3
      .brushX()
      .extent([
        [0, 0],
        [PLOT_WIDTH, OVERVIEW_PLOT_HEIGHT],
      ])
      .on('brush end', (event: d3.D3BrushEvent<unknown>) => {
        if (syncingRef.current) return;
        const selection = event.selection as [number, number] | null;
        if (!selection) {
          applyDomain(TIMELINE_MIN_YEAR, TIMELINE_MAX_YEAR, null);
          return;
        }
        const [px0, px1] = selection;
        if (px1 - px0 < 8) return;
        const nextStart = baseXScale.invert(px0);
        const nextEnd = baseXScale.invert(px1);
        setDomain([nextStart, nextEnd]);
        setActiveCenturyIndex(null);

        if (zoomOverlayRef.current && zoomBehaviorRef.current) {
          const k = Math.max(1, Math.min(22, PLOT_WIDTH / (px1 - px0)));
          const tx = -px0 * k;
          syncingRef.current = true;
          d3.select(zoomOverlayRef.current).call(
            zoomBehaviorRef.current.transform,
            d3.zoomIdentity.translate(tx, 0).scale(k)
          );
          syncingRef.current = false;
        }
      });

    brushBehaviorRef.current = brush;
    const g = d3.select(brushEl);
    g.call(brush);
    syncingRef.current = true;
    g.call(brush.move, [0, PLOT_WIDTH]);
    syncingRef.current = false;

    return () => {
      g.on('.brush', null);
    };
  }, [baseXScale]);

  // Zoom toolbar handlers
  const handleZoomIn = () => {
    const span = domain[1] - domain[0];
    const center = (domain[0] + domain[1]) / 2;
    const nextSpan = Math.max(50, span * 0.55);
    let nextStart = center - nextSpan / 2;
    let nextEnd = center + nextSpan / 2;
    if (nextStart < TIMELINE_MIN_YEAR) {
      nextStart = TIMELINE_MIN_YEAR;
      nextEnd = Math.min(TIMELINE_MAX_YEAR, nextStart + nextSpan);
    }
    if (nextEnd > TIMELINE_MAX_YEAR) {
      nextEnd = TIMELINE_MAX_YEAR;
      nextStart = Math.max(TIMELINE_MIN_YEAR, nextEnd - nextSpan);
    }
    applyDomain(nextStart, nextEnd, null);
  };

  const handleZoomOut = () => {
    const span = domain[1] - domain[0];
    const center = (domain[0] + domain[1]) / 2;
    const nextSpan = Math.min(TIMELINE_MAX_YEAR - TIMELINE_MIN_YEAR, span * 1.75);
    let nextStart = center - nextSpan / 2;
    let nextEnd = center + nextSpan / 2;
    if (nextStart < TIMELINE_MIN_YEAR) {
      nextStart = TIMELINE_MIN_YEAR;
      nextEnd = Math.min(TIMELINE_MAX_YEAR, nextStart + nextSpan);
    }
    if (nextEnd > TIMELINE_MAX_YEAR) {
      nextEnd = TIMELINE_MAX_YEAR;
      nextStart = Math.max(TIMELINE_MIN_YEAR, nextEnd - nextSpan);
    }
    applyDomain(nextStart, nextEnd, null);
  };

  const handleSelectCentury = (index: number) => {
    if (activeCenturyIndex === index) {
      applyDomain(TIMELINE_MIN_YEAR, TIMELINE_MAX_YEAR, null);
      return;
    }
    const span = CENTURY_SPANS[index];
    if (!span) return;
    // Slight 5-year visual padding on edges unless at boundary so markers right on 1700/1900 are cleanly inside
    const padStart = Math.max(TIMELINE_MIN_YEAR, span.startYear);
    const padEnd = Math.min(TIMELINE_MAX_YEAR, span.endYear);
    applyDomain(padStart, padEnd, index);
  };

  // Axis ticks calculated cleanly by D3
  const xTicks = useMemo(() => {
    const span = domain[1] - domain[0];
    const targetTickCount = span <= 120 ? 10 : span <= 350 ? 9 : 13;
    return xScale.ticks(targetTickCount);
  }, [xScale, domain]);

  const yTicks = useMemo(() => yScale.ticks(4), [yScale]);

  // Packed non-overlapping timeline event rug points for visible window
  const packedPoints = useMemo(() => {
    return packEventTimelinePoints(
      windowAnalysis.matchingEvents,
      (year) => xScale(year),
      15,
      3
    );
  }, [windowAnalysis.matchingEvents, xScale]);

  // Closest density sample for hover crosshair readout
  const hoveredDensityPoint = useMemo(() => {
    if (hoveredYear === null || densitySeries.length === 0) return null;
    const bisector = d3.bisector<DensityPoint, number>((d) => d.year).center;
    const idx = bisector(densitySeries, hoveredYear);
    return densitySeries[Math.max(0, Math.min(densitySeries.length - 1, idx))] ?? null;
  }, [hoveredYear, densitySeries]);

  const hoveredEvent = useMemo(
    () =>
      hoveredEventId
        ? windowAnalysis.matchingEvents.find((e) => e.id === hoveredEventId) ?? null
        : null,
    [hoveredEventId, windowAnalysis.matchingEvents]
  );

  // Max type count for Event Type Distribution D3 bar width scaling
  const maxTypeCount = Math.max(
    1,
    ...windowAnalysis.eventTypeDistribution.map((row) => row.count)
  );

  // Visible primary non-overlapping era bands clipped to current X domain
  const visibleEraBands = useMemo(() => {
    const shortLabels: Record<string, string> = {
      'early-arab-ghaznavid': 'Arab & Ghaznavid',
      'delhi-regional-sultanates': 'Sultanates',
      'mughal-empire': 'Mughal Era',
      'british-eic': 'British EIC',
      'british-crown': 'British Crown',
      'partition-post-independence': 'Partition',
      'contemporary-period': 'Contemporary',
    };
    return eras
      .filter((era) => era.id in shortLabels)
      .map((era, idx) => {
        const clampedStart = Math.max(domain[0], era.start_year);
        const clampedEnd = Math.min(domain[1], era.end_year);
        if (clampedEnd <= clampedStart) return null;
        const x0 = xScale(clampedStart);
        const x1 = xScale(clampedEnd);
        return {
          era,
          label: shortLabels[era.id],
          idx,
          x0,
          width: x1 - x0,
        };
      })
      .filter((b): b is NonNullable<typeof b> => b !== null);
  }, [eras, domain, xScale]);

  const activeWindowLabel =
    activeCenturyIndex !== null
      ? lang === 'hi'
        ? CENTURY_SPANS[activeCenturyIndex].hiLabel
        : CENTURY_SPANS[activeCenturyIndex].fullLabel
      : `${Math.round(domain[0])}–${Math.round(domain[1])} CE`;

  return (
    <section
      data-testid="centuries-view"
      aria-label="Centuries View D3 Frequency Density Timeline"
      className="space-y-5"
    >
      {/* Editorial Section Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 border-b border-[#DDD7CB] pb-3.5">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#78716C]">
            D3 Kernel Density Timeline · 700 CE – Present
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1 flex items-center gap-2">
            <Activity className="w-5 h-5 text-[#7C2D12] shrink-0" aria-hidden="true" />
            Centuries View: Event Frequency Density &amp; Typology
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs font-mono tabular-nums text-[#57534E]">
          <span data-testid="centuries-window-readout">
            Window: <strong className="text-[#7C2D12]">{activeWindowLabel}</strong>
          </span>
          <span aria-hidden="true" className="hidden sm:inline text-[#C7BFA9]">
            ·
          </span>
          <span data-testid="centuries-window-count">
            <strong className="text-[#1C1917]">{windowAnalysis.matchingEvents.length}</strong>{' '}
            {windowAnalysis.matchingEvents.length === 1 ? 'record' : 'records'}
          </span>
          {windowAnalysis.peakYear !== null && (
            <>
              <span aria-hidden="true" className="hidden sm:inline text-[#C7BFA9]">
                ·
              </span>
              <span>
                Peak density:{' '}
                <strong className="text-[#1C1917]">c. {windowAnalysis.peakYear} CE</strong> (
                {windowAnalysis.peakDensity}/c.)
              </span>
            </>
          )}
          {compact && onOpenFullCenturiesView && (
            <button
              type="button"
              onClick={onOpenFullCenturiesView}
              className="font-sans text-xs font-medium text-[#1E3A8A] hover:underline inline-flex items-center gap-1 ml-1"
            >
              Full Centuries View
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Main Interactive D3 Density Curve Card */}
      <div className="bg-white border border-[#DDD7CB] rounded-sm overflow-hidden">
        {/* D3 Visualization Toolbar */}
        <div className="px-4 py-3 border-b border-[#DDD7CB] bg-[#FAF8F4] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Curve Mode Segmented Toggle */}
            <div
              role="group"
              aria-label="Density curve representation mode"
              className="inline-flex items-center p-0.5 bg-[#EFECE4] border border-[#DDD7CB] rounded-sm"
            >
              <button
                type="button"
                data-testid="curve-mode-scope"
                onClick={() => setCurveMode('scope_density')}
                className={`px-2.5 py-1 text-xs font-medium rounded-xs inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  curveMode === 'scope_density'
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                <Activity className="w-3.5 h-3.5 text-[#7C2D12]" aria-hidden="true" />
                Scope Density Curve
              </button>
              <button
                type="button"
                data-testid="curve-mode-stacked"
                onClick={() => setCurveMode('stacked_types')}
                className={`px-2.5 py-1 text-xs font-medium rounded-xs inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                  curveMode === 'stacked_types'
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-[#7C2D12]" aria-hidden="true" />
                Stacked Event Types
              </button>
            </div>

            {/* KDE Bandwidth Resolution */}
            <div
              role="group"
              aria-label="Kernel density smoothing bandwidth"
              className="inline-flex items-center p-0.5 bg-[#EFECE4] border border-[#DDD7CB] rounded-sm text-[11px]"
            >
              {(
                [
                  { id: 'adaptive', label: 'Adaptive KDE' },
                  { id: 'broad', label: 'Broad Waves' },
                  { id: 'fine', label: 'Fine Detail' },
                ] as { id: DensityBandwidthMode; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setBandwidthMode(opt.id)}
                  className={`px-2 py-1 font-medium rounded-xs transition-colors whitespace-nowrap ${
                    bandwidthMode === opt.id
                      ? 'bg-white text-[#1C1917] shadow-xs'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Zoom & Window Actions */}
          <div className="flex items-center gap-1.5">
            <span className="hidden xl:inline text-[11px] font-mono text-[#78716C] mr-1.5">
              σ = {Math.round(activeBandwidth)} yrs · Scroll or drag to zoom
            </span>
            <button
              type="button"
              data-testid="centuries-zoom-in"
              onClick={handleZoomIn}
              aria-label="Zoom in timeline"
              className="p-1.5 bg-white border border-[#DDD7CB] rounded-xs text-[#44403C] hover:bg-[#EFECE4] transition-colors"
            >
              <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-testid="centuries-zoom-out"
              onClick={handleZoomOut}
              disabled={!isZoomed}
              aria-label="Zoom out timeline"
              className="p-1.5 bg-white border border-[#DDD7CB] rounded-xs text-[#44403C] hover:bg-[#EFECE4] disabled:opacity-40 transition-colors"
            >
              <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              data-testid="centuries-zoom-reset"
              onClick={() => applyDomain(TIMELINE_MIN_YEAR, TIMELINE_MAX_YEAR, null)}
              disabled={!isZoomed}
              className="px-2.5 py-1.5 bg-white border border-[#DDD7CB] rounded-xs text-xs font-medium text-[#44403C] hover:bg-[#EFECE4] disabled:opacity-40 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              700–2025
            </button>
          </div>
        </div>

        {/* 14-Century Quick-Zoom Strip */}
        <div className="px-4 py-2.5 border-b border-[#EFECE4] bg-[#FCFBF8] overflow-x-auto">
          <div
            role="group"
            aria-label="Zoom directly into a specific century"
            data-testid="century-zoom-strip"
            className="min-w-[740px] grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1"
          >
            {centuryQuickCounts.map(({ span, count }) => {
              const isSelected = activeCenturyIndex === span.index;
              const overlapsCurrent =
                span.endYear >= domain[0] && span.startYear <= domain[1] && isZoomed;
              return (
                <button
                  key={span.startYear}
                  type="button"
                  data-testid={`century-btn-${span.startYear}`}
                  onClick={() => handleSelectCentury(span.index)}
                  aria-pressed={isSelected}
                  title={`Zoom into ${span.fullLabel} (${count} records)`}
                  className={`px-1 py-1.5 rounded-xs border text-center transition-colors focus-visible:outline-2 focus-visible:outline-[#1E3A8A] ${
                    isSelected
                      ? 'bg-[#7C2D12] text-[#F8F6F1] border-[#7C2D12]'
                      : overlapsCurrent
                        ? 'bg-[#F4EFE6] text-[#7C2D12] border-[#C9B79C]'
                        : count > 0
                          ? 'bg-white text-[#292524] border-[#E6E1D6] hover:border-[#B5A996] hover:bg-[#FAF8F4]'
                          : 'bg-[#F8F6F1] text-[#A8A29E] border-[#EFECE4] hover:text-[#57534E]'
                  }`}
                >
                  <div className="text-[10px] font-mono leading-none font-medium">
                    {span.shortLabel}
                  </div>
                  <div
                    className={`text-[10px] font-mono tabular-nums mt-1 leading-none ${
                      isSelected ? 'text-[#FDE8D8]' : count > 0 ? 'text-[#78716C]' : 'text-[#C7BFA9]'
                    }`}
                  >
                    {count}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main D3 Density Curve SVG */}
        <div className="relative bg-[#FCFBF8] px-2 pt-2">
          <svg
            data-testid="centuries-density-svg"
            viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
            className="w-full h-auto block select-none"
            role="img"
            aria-label={`D3 frequency density curve of ${windowAnalysis.matchingEvents.length} historical records across ${activeWindowLabel}`}
          >
            <defs>
              <clipPath id="centuries-plot-clip">
                <rect x={0} y={-24} width={PLOT_WIDTH} height={PLOT_HEIGHT + 28} />
              </clipPath>
              <linearGradient id="total-density-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1C1917" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#1C1917" stopOpacity="0.01" />
              </linearGradient>
              <linearGradient id="targeted-density-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#9A3412" stopOpacity="0.34" />
                <stop offset="100%" stopColor="#9A3412" stopOpacity="0.04" />
              </linearGradient>
            </defs>

            <g transform={`translate(${MARGIN.left}, ${MARGIN.top})`}>
              {/* Subtle Historical Era Context Bands at Top */}
              <g clipPath="url(#centuries-plot-clip)" aria-label="Historical era bands">
                {visibleEraBands.map(({ era, label, idx, x0, width }) => (
                  <g key={era.id}>
                    <rect
                      x={x0}
                      y={0}
                      width={width}
                      height={CURVE_HEIGHT}
                      fill={idx % 2 === 0 ? '#F6F2E9' : '#FCFBF8'}
                      opacity={0.75}
                    />
                    <line
                      x1={x0}
                      x2={x0}
                      y1={0}
                      y2={CURVE_HEIGHT}
                      stroke="#E5DFD3"
                      strokeWidth={0.8}
                      strokeDasharray="2 3"
                    />
                    {width >= 64 && (
                      <text
                        x={x0 + 5}
                        y={-10}
                        className="fill-[#78716C] text-[9px] font-mono uppercase tracking-wider"
                      >
                        {label}
                      </text>
                    )}
                  </g>
                ))}
              </g>

              {/* Horizontal Y Gridlines & Axis Ticks */}
              <g aria-label="Frequency density axis">
                {yTicks.map((tick) => {
                  const y = yScale(tick);
                  return (
                    <g key={tick}>
                      <line
                        x1={0}
                        x2={PLOT_WIDTH}
                        y1={y}
                        y2={y}
                        stroke="#E7E2D8"
                        strokeWidth={tick === 0 ? 1.1 : 0.75}
                      />
                      <text
                        x={-8}
                        y={y + 3}
                        textAnchor="end"
                        className="fill-[#78716C] text-[10px] font-mono tabular-nums"
                      >
                        {tick.toFixed(1)}
                      </text>
                    </g>
                  );
                })}
                <text
                  transform={`translate(-40, ${CURVE_HEIGHT / 2}) rotate(-90)`}
                  textAnchor="middle"
                  className="fill-[#78716C] text-[9.5px] font-mono uppercase tracking-wider"
                >
                  Events / Century Rate
                </text>
              </g>

              {/* Density Curve Layers (Clipped cleanly to plot viewport) */}
              <g clipPath="url(#centuries-plot-clip)">
                {curveMode === 'scope_density' ? (
                  <>
                    {/* Total Frequency Area & Stroke */}
                    <path d={totalAreaPath} fill="url(#total-density-fill)" />
                    <path
                      d={totalLinePath}
                      fill="none"
                      stroke="#1C1917"
                      strokeWidth={2}
                      strokeLinejoin="round"
                    />

                    {/* Hindus Specifically Targeted Area & Stroke */}
                    <path d={targetedAreaPath} fill="url(#targeted-density-fill)" />
                    <path
                      d={targetedLinePath}
                      fill="none"
                      stroke="#9A3412"
                      strokeWidth={1.9}
                      strokeLinejoin="round"
                    />

                    {/* Indians Broadly Density Line */}
                    <path
                      d={broadLinePath}
                      fill="none"
                      stroke="#B45309"
                      strokeWidth={1.6}
                      strokeDasharray="5 3"
                    />

                    {/* Contextual Balance Density Line */}
                    <path
                      d={contextualLinePath}
                      fill="none"
                      stroke="#1E3A8A"
                      strokeWidth={1.5}
                      strokeDasharray="2 3"
                    />
                  </>
                ) : (
                  /* Stacked Event-Type Density Stream via d3.stack() */
                  stackedPaths.map(({ key, meta, path }) => {
                    const dimmed = highlightedFamily !== null && highlightedFamily !== key;
                    return (
                      <path
                        key={key}
                        d={path}
                        fill={meta.color}
                        fillOpacity={dimmed ? 0.14 : 0.72}
                        stroke="#FCFBF8"
                        strokeWidth={0.7}
                        onMouseEnter={() => setHighlightedFamily(key)}
                        onMouseLeave={() => setHighlightedFamily(null)}
                        className="transition-opacity cursor-pointer"
                      >
                        <title>{lang === 'hi' ? meta.hi : meta.en}</title>
                      </path>
                    );
                  })
                )}

                {/* Hover Vertical Hairline & Intersection Dot */}
                {hoveredDensityPoint && (
                  <g className="pointer-events-none">
                    <line
                      x1={xScale(hoveredDensityPoint.year)}
                      x2={xScale(hoveredDensityPoint.year)}
                      y1={0}
                      y2={PLOT_HEIGHT}
                      stroke="#7C2D12"
                      strokeWidth={1}
                      strokeDasharray="3 3"
                      opacity={0.75}
                    />
                    <circle
                      cx={xScale(hoveredDensityPoint.year)}
                      cy={yScale(hoveredDensityPoint.total)}
                      r={4}
                      fill="#7C2D12"
                      stroke="#FCFBF8"
                      strokeWidth={1.5}
                    />
                  </g>
                )}
              </g>

              {/* Interactive D3 Zoom & Hover Capture Surface (over curve region) */}
              <rect
                ref={zoomOverlayRef}
                x={0}
                y={0}
                width={PLOT_WIDTH}
                height={CURVE_HEIGHT}
                fill="transparent"
                className="cursor-grab active:cursor-grabbing"
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const relX = ((e.clientX - rect.left) / rect.width) * PLOT_WIDTH;
                  const yr = xScale.invert(relX);
                  setHoveredYear(Math.max(TIMELINE_MIN_YEAR, Math.min(TIMELINE_MAX_YEAR, yr)));
                }}
                onMouseLeave={() => setHoveredYear(null)}
              />

              {/* Event Rug Strip Divider */}
              <line
                x1={0}
                x2={PLOT_WIDTH}
                y1={CURVE_HEIGHT}
                y2={CURVE_HEIGHT}
                stroke="#C9C1B2"
                strokeWidth={1}
              />

              {/* Individual Documented Events Timeline Rug (Non-overlapping Beeswarm Lanes) */}
              <g
                clipPath="url(#centuries-plot-clip)"
                aria-label="Individual documented records plotted by year"
              >
                <rect
                  x={0}
                  y={CURVE_HEIGHT + 1}
                  width={PLOT_WIDTH}
                  height={42}
                  fill="#F6F2E9"
                  opacity={0.55}
                />
                {packedPoints.map(({ event, year, lane }) => {
                  const cx = xScale(year);
                  const cy = CURVE_HEIGHT + 11 + lane * 12;
                  const isCtx =
                    event.is_contextual || event.target_scope === 'Contextual historical record';
                  const isTargeted = event.target_scope === 'Hindus specifically targeted';
                  const isHovered = hoveredEventId === event.id;

                  return (
                    <g
                      key={event.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`${event.title} (${event.date_display})`}
                      onClick={() => onSelectEvent(event)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectEvent(event);
                        }
                      }}
                      onMouseEnter={() => {
                        setHoveredEventId(event.id);
                        setHoveredYear(year);
                      }}
                      onMouseLeave={() => {
                        setHoveredEventId(null);
                        setHoveredYear(null);
                      }}
                      className="cursor-pointer focus:outline-none"
                    >
                      <line
                        x1={cx}
                        x2={cx}
                        y1={CURVE_HEIGHT}
                        y2={cy}
                        stroke={isHovered ? '#7C2D12' : '#D6CEBE'}
                        strokeWidth={isHovered ? 1.4 : 0.8}
                      />
                      {isCtx ? (
                        <polygon
                          points={`${cx},${cy - 5} ${cx + 5},${cy} ${cx},${cy + 5} ${cx - 5},${cy}`}
                          fill="#1E3A8A"
                          stroke="#FFFFFF"
                          strokeWidth={1.1}
                        />
                      ) : (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={isHovered ? 5.5 : 4.2}
                          fill={isTargeted ? '#9A3412' : '#B45309'}
                          fillOpacity={isTargeted ? 0.92 : 0.72}
                          stroke={isHovered ? '#1C1917' : '#FFFFFF'}
                          strokeWidth={isHovered ? 1.6 : 1.1}
                        />
                      )}
                    </g>
                  );
                })}
              </g>

              {/* Bottom X Timeline Axis */}
              <g transform={`translate(0, ${PLOT_HEIGHT})`} aria-label="Timeline years">
                <line x1={0} x2={PLOT_WIDTH} y1={0} y2={0} stroke="#A8A29E" strokeWidth={1} />
                {xTicks.map((yr) => {
                  const tx = xScale(yr);
                  return (
                    <g key={yr} transform={`translate(${tx}, 0)`}>
                      <line y1={0} y2={6} stroke="#78716C" strokeWidth={1} />
                      <text
                        y={20}
                        textAnchor="middle"
                        className="fill-[#44403C] text-[11px] font-mono tabular-nums"
                      >
                        {Math.round(yr)} CE
                      </text>
                    </g>
                  );
                })}
                <text
                  x={PLOT_WIDTH / 2}
                  y={42}
                  textAnchor="middle"
                  className="fill-[#78716C] text-[10px] font-mono uppercase tracking-[0.14em]"
                >
                  Historical Timeline ({Math.round(domain[0])} – {Math.round(domain[1])} CE) · Click
                  any dot along baseline to open dossier
                </text>
              </g>
            </g>
          </svg>

          {/* Floating Crosshair / Event Inspection Readout */}
          {(hoveredEvent || hoveredDensityPoint) && (
            <div className="pointer-events-none absolute top-3 right-5 bg-white/95 backdrop-blur-xs border border-[#C9C1B2] rounded-sm px-3 py-2 shadow-sm max-w-xs text-xs">
              {hoveredEvent ? (
                <div className="space-y-0.5">
                  <div className="font-mono text-[10px] text-[#78716C] flex items-center justify-between gap-2">
                    <span>{hoveredEvent.date_display}</span>
                    <span>{getRegionLabel(hoveredEvent.region, lang)}</span>
                  </div>
                  <div className="font-serif text-sm font-semibold text-[#1C1917] leading-snug">
                    {lang === 'hi' ? hoveredEvent.title_hi : hoveredEvent.title}
                  </div>
                  <div className="text-[11px] text-[#7C2D12]">{hoveredEvent.target_scope}</div>
                </div>
              ) : (
                hoveredDensityPoint && (
                  <div className="space-y-1 font-mono tabular-nums text-[11px]">
                    <div className="font-semibold text-[#1C1917]">
                      Year c. {Math.round(hoveredDensityPoint.year)} CE
                    </div>
                    <div className="text-[#44403C]">
                      Total rate: <strong>{hoveredDensityPoint.total.toFixed(2)}</strong> / century
                    </div>
                    <div className="flex items-center gap-3 text-[10px] text-[#57534E]">
                      <span className="text-[#9A3412]">
                        Targeted: {hoveredDensityPoint.targeted.toFixed(2)}
                      </span>
                      <span className="text-[#B45309]">
                        Broad: {hoveredDensityPoint.broad.toFixed(2)}
                      </span>
                      <span className="text-[#1E3A8A]">
                        Context: {hoveredDensityPoint.contextual.toFixed(2)}
                      </span>
                    </div>
                  </div>
                )
              )}
            </div>
          )}
        </div>

        {/* Overview Context Mini-Map with D3 BrushX */}
        <div className="border-t border-[#EFECE4] bg-[#F8F6F1] px-2 py-1.5">
          <div className="px-4 flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[#78716C]">
            <span>Overview Navigator (Drag handles to focus any span)</span>
            <span>700 CE – 2025 CE</span>
          </div>
          <svg
            data-testid="centuries-overview-brush"
            viewBox={`0 0 ${CHART_WIDTH} ${OVERVIEW_HEIGHT}`}
            className="w-full h-auto block select-none"
            aria-label="Timeline overview brush navigator"
          >
            <g transform={`translate(${OVERVIEW_MARGIN.left}, ${OVERVIEW_MARGIN.top})`}>
              <path
                d={overviewAreaPath}
                fill="#7C2D12"
                fillOpacity={0.22}
                stroke="#7C2D12"
                strokeWidth={1.1}
              />
              {[700, 1000, 1300, 1600, 1900, 2025].map((yr) => (
                <text
                  key={yr}
                  x={baseXScale(yr)}
                  y={OVERVIEW_PLOT_HEIGHT + 14}
                  textAnchor="middle"
                  className="fill-[#78716C] text-[9.5px] font-mono tabular-nums"
                >
                  {yr}
                </text>
              ))}
              {/* D3 BrushX Mount Group */}
              <g
                ref={brushGroupRef}
                className="[&_.selection]:fill-[#1E3A8A]/15 [&_.selection]:stroke-[#1E3A8A] [&_.selection]:stroke-[1.2] [&_.handle]:fill-[#7C2D12]"
              />
            </g>
          </svg>
        </div>

        {/* Inline Legend Strip */}
        <div className="px-4 py-2.5 border-t border-[#DDD7CB] bg-[#FAF8F4] flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#57534E]">
          {curveMode === 'scope_density' ? (
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-0.5 bg-[#1C1917] inline-block" aria-hidden="true" />
                Total Frequency Density
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 h-2 bg-[#9A3412]/50 border-t-2 border-[#9A3412] inline-block" aria-hidden="true" />
                Hindus Specifically Targeted
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 border-t-2 border-dashed border-[#B45309] inline-block" aria-hidden="true" />
                Indians Broadly (Hindus among victims)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-4 border-t-2 border-dotted border-[#1E3A8A] inline-block" aria-hidden="true" />
                Contextual Balance Record
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              {EVENT_TYPE_FAMILIES.map((fam) => (
                <button
                  key={fam.id}
                  type="button"
                  onMouseEnter={() => setHighlightedFamily(fam.id)}
                  onMouseLeave={() => setHighlightedFamily(null)}
                  className={`inline-flex items-center gap-1.5 transition-opacity ${
                    highlightedFamily && highlightedFamily !== fam.id ? 'opacity-40' : ''
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 inline-block rounded-[1px]"
                    style={{ backgroundColor: fam.color }}
                    aria-hidden="true"
                  />
                  <span>{lang === 'hi' ? fam.hi : fam.en}</span>
                </button>
              ))}
            </div>
          )}

          {onInspectWindowOnMap && (
            <button
              type="button"
              onClick={() => onInspectWindowOnMap(Math.round(domain[1]))}
              className="text-xs font-medium text-[#1E3A8A] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
              View {Math.round(domain[1])} CE on Map
            </button>
          )}
        </div>
      </div>

      {/* Live Zoomed-Window Event Type Distribution + Chronological Ledger */}
      <div className={`grid grid-cols-1 ${compact ? 'lg:grid-cols-12' : 'lg:grid-cols-12'} gap-6`}>
        {/* Event Type Distribution for Active Zoomed Century / Window */}
        <div
          data-testid="centuries-type-distribution"
          className={`${compact ? 'lg:col-span-7' : 'lg:col-span-6'} bg-white border border-[#DDD7CB] p-4 sm:p-5 rounded-sm`}
        >
          <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                Event Type Distribution · {activeWindowLabel}
              </h3>
              <p className="text-xs text-[#78716C]">
                Dynamically updates as you zoom or select a century. Click any bar to cross-filter.
              </p>
            </div>
            <div className="text-[11px] font-mono tabular-nums text-[#57534E]">
              {windowAnalysis.eventTypeDistribution.length} active forms
            </div>
          </div>

          {/* Scope Composition Summary Strip */}
          {windowAnalysis.matchingEvents.length > 0 && (
            <div className="mb-4 pb-3 border-b border-[#EFECE4] space-y-1.5">
              <div className="h-2 w-full bg-[#EFECE4] rounded-xs overflow-hidden flex">
                {windowAnalysis.targetedCount > 0 && (
                  <div
                    style={{
                      width: `${(windowAnalysis.targetedCount / windowAnalysis.matchingEvents.length) * 100}%`,
                    }}
                    className="h-full bg-[#9A3412]"
                    title={`Hindus specifically targeted: ${windowAnalysis.targetedCount}`}
                  />
                )}
                {windowAnalysis.broadCount > 0 && (
                  <div
                    style={{
                      width: `${(windowAnalysis.broadCount / windowAnalysis.matchingEvents.length) * 100}%`,
                    }}
                    className="h-full bg-[#B45309]/75"
                    title={`Indians broadly: ${windowAnalysis.broadCount}`}
                  />
                )}
                {windowAnalysis.contextualCount > 0 && (
                  <div
                    style={{
                      width: `${(windowAnalysis.contextualCount / windowAnalysis.matchingEvents.length) * 100}%`,
                    }}
                    className="h-full bg-[#1E3A8A]"
                    title={`Contextual balance: ${windowAnalysis.contextualCount}`}
                  />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-0.5 text-[11px] font-mono tabular-nums text-[#57534E]">
                <span>
                  <strong className="text-[#9A3412]">{windowAnalysis.targetedCount}</strong> Hindus
                  targeted
                </span>
                <span>
                  <strong className="text-[#78350F]">{windowAnalysis.broadCount}</strong> Indians
                  broadly
                </span>
                <span>
                  <strong className="text-[#1E3A8A]">{windowAnalysis.contextualCount}</strong>{' '}
                  contextual
                </span>
              </div>
            </div>
          )}

          {windowAnalysis.eventTypeDistribution.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#78716C] space-y-2">
              <p>No documented records fall within {activeWindowLabel} under active filters.</p>
              <button
                type="button"
                onClick={() => applyDomain(TIMELINE_MIN_YEAR, TIMELINE_MAX_YEAR, null)}
                className="text-[#1E3A8A] font-medium hover:underline"
              >
                Reset timeline to 700–2025 CE
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              {windowAnalysis.eventTypeDistribution.map((row) => {
                const isActive = activeTypeFilter === row.id;
                const widthPct = Math.max(6, Math.round((row.count / maxTypeCount) * 100));
                return (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => onSelectType(isActive ? 'all' : row.id)}
                    className={`w-full text-left p-1.5 -mx-1.5 rounded-sm transition-colors ${
                      isActive ? 'bg-[#F4EFE6]' : 'hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`truncate ${
                          isActive ? 'font-semibold text-[#7C2D12]' : 'text-[#292524]'
                        }`}
                      >
                        {row.label}
                      </span>
                      <span className="font-mono tabular-nums text-[#57534E] shrink-0">
                        {row.count}{' '}
                        <span className="text-[#A8A29E]">({row.shareOfWindowEventsPct}%)</span>
                      </span>
                    </div>
                    <div className="mt-1 h-2 w-full bg-[#F1EDE4] rounded-xs overflow-hidden">
                      <div
                        className="h-full transition-all"
                        style={{
                          width: `${widthPct}%`,
                          backgroundColor: row.color,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Zoomed-Window Chronological Event Records */}
        <div
          data-testid="centuries-window-events"
          className={`${compact ? 'lg:col-span-5' : 'lg:col-span-6'} bg-white border border-[#DDD7CB] rounded-sm overflow-hidden flex flex-col`}
        >
          <div className="px-4 py-3.5 border-b border-[#DDD7CB] bg-[#FAF8F4] flex items-center justify-between gap-2">
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                Records in {activeWindowLabel}
              </h3>
              <p className="text-xs text-[#78716C]">
                Select any entry to inspect primary &amp; scholarly sources.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-[#57534E]">
              {windowAnalysis.matchingEvents.length}
            </span>
          </div>

          {windowAnalysis.matchingEvents.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#78716C]">
              No matching records in this zoomed century window.
            </div>
          ) : (
            <ul className="divide-y divide-[#EFECE4] max-h-[380px] overflow-y-auto">
              {windowAnalysis.matchingEvents.map((ev) => (
                <li key={ev.id}>
                  <button
                    type="button"
                    onClick={() => onSelectEvent(ev)}
                    className="w-full text-left px-4 py-3 hover:bg-[#FAF8F4] transition-colors"
                  >
                    <div className="text-[11px] font-mono tabular-nums text-[#78716C] flex items-center justify-between gap-2">
                      <span>{ev.date_display}</span>
                      <span>{getRegionLabel(ev.region, lang)}</span>
                    </div>
                    <div className="font-serif text-[16px] font-semibold text-[#1C1917] mt-0.5 leading-snug">
                      {lang === 'hi' ? ev.title_hi : ev.title}
                    </div>
                    <div className="mt-1 text-xs text-[#57534E] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span
                        className={
                          ev.is_contextual
                            ? 'text-[#1E3A8A] font-medium'
                            : ev.target_scope === 'Hindus specifically targeted'
                              ? 'text-[#7C2D12] font-medium'
                              : 'text-[#44403C]'
                        }
                      >
                        {ev.target_scope}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {formatCasualtyRange(ev.casualty_range.low, ev.casualty_range.high)}
                      </span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
