import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { geoGraticule, geoPath } from 'd3-geo';
import type { GeoPermissibleObjects } from 'd3-geo';
import {
  Play,
  Pause,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Layers,
  Flame,
  MapPin,
  Compass,
  Route,
  Box,
  Map as MapIcon,
  ChevronLeft,
  ChevronRight,
  Navigation,
  X,
  FileText,
} from 'lucide-react';
import historicalEras from '../data/boundaries/historical_eras.json';
import historicalRoutesRaw from '../data/historicalRoutes.json';
import type { HistoricalEvent, Language, SourceEntry } from '../types/archive';
import {
  CONFIDENCE_LABELS,
  formatCasualtyRange,
  getMarkerRadius,
  getRegionLabel,
} from '../lib/constants';
import { getBoundaryLayerForYear } from '../lib/filters';
import {
  ANCIENT_UTTARAPATHA_ROUTE,
  AUTHENTIC_RIVERS,
  buildSmoothSplinePath,
  createSouthAsiaProjection,
  generateSouthAsiaRelief,
  MAP_HEIGHT,
  MAP_LABELS,
  MAP_WIDTH,
  MOUNTAIN_PASSES,
  southAsiaRaw,
} from '../lib/southAsiaGeo';
import {
  buildRouteSvgPath,
  filterHistoricalRoutes,
  type HistoricalRoute,
  type RouteCategory,
} from '../lib/visualStories';
import { SOURCE_RELIABILITY_META, UI_STRINGS } from '../lib/i18n';
import { STORY_FLYOVER_STOPS } from '../lib/storyFlyovers';
import type { FlyoverFocusTarget } from './HistoricalMap3D';

const HistoricalMap3D = lazy(() =>
  import('./HistoricalMap3D').then((m) => ({ default: m.HistoricalMap3D }))
);

const historicalRoutes = historicalRoutesRaw as HistoricalRoute[];

interface HistoricalMapProps {
  events: HistoricalEvent[];
  sources: SourceEntry[];
  lang: Language;
  yearCeiling: number;
  filterByYear: boolean;
  onYearChange: (year: number) => void;
  onToggleFilterByYear: (enabled: boolean) => void;
  isPlayingSpread: boolean;
  onTogglePlaySpread: () => void;
  selectedEventId: string | null;
  onSelectEvent: (event: HistoricalEvent) => void;
  onSelectEventById?: (eventId: string) => void;
  onHighlightEventId?: (eventId: string | null) => void;
  showRoutesExternal?: boolean;
  onToggleRoutesExternal?: (enabled: boolean) => void;
}

const SVG_WIDTH = MAP_WIDTH;
const SVG_HEIGHT = MAP_HEIGHT;

export function HistoricalMap({
  events,
  sources,
  lang,
  yearCeiling,
  filterByYear,
  onYearChange,
  onToggleFilterByYear,
  isPlayingSpread,
  onTogglePlaySpread,
  selectedEventId,
  onSelectEvent,
  onSelectEventById,
  onHighlightEventId,
  showRoutesExternal,
  onToggleRoutesExternal,
}: HistoricalMapProps) {
  const t = UI_STRINGS[lang];
  const [mapDimension, setMapDimension] = useState<'2d' | '3d'>('2d');
  const [vizMode, setVizMode] = useState<'markers' | 'heatmap'>('markers');
  const [showEraBoundaries, setShowEraBoundaries] = useState(true);
  const [showAncientGeography, setShowAncientGeography] = useState(true);
  const [localShowRoutes, setLocalShowRoutes] = useState(true);
  const [routeCategory, setRouteCategory] = useState<'all' | RouteCategory>('all');
  const [zoomLevel, setZoomLevel] = useState(1);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ clientX: number; clientY: number; panX: number; panY: number } | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoveredEvent, setHoveredEvent] = useState<HistoricalEvent | null>(null);
  const [hoveredRoute, setHoveredRoute] = useState<HistoricalRoute | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [flyoverIndex, setFlyoverIndex] = useState<number | null>(null);
  const [flyoverPlaying, setFlyoverPlaying] = useState(false);
  const [flyoverSeq, setFlyoverSeq] = useState(0);
  const [flyoverHighlightId, setFlyoverHighlightId] = useState<string | null>(null);

  const sourceMap = useMemo(() => new Map(sources.map((s) => [s.id, s])), [sources]);
  const activeFlyoverStop = flyoverIndex !== null ? STORY_FLYOVER_STOPS[flyoverIndex] : null;
  const activeFlyoverSource = activeFlyoverStop
    ? sourceMap.get(activeFlyoverStop.sourceId) ?? null
    : null;
  const flyoverFocus: FlyoverFocusTarget | null = activeFlyoverStop
    ? {
        lng: activeFlyoverStop.focusLng,
        lat: activeFlyoverStop.focusLat,
        dist: activeFlyoverStop.camera3dDist,
        seq: flyoverSeq,
      }
    : null;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const showHistoricalRoutes =
    showRoutesExternal !== undefined ? showRoutesExternal : localShowRoutes;

  const toggleHistoricalRoutes = () => {
    const next = !showHistoricalRoutes;
    if (onToggleRoutesExternal) {
      onToggleRoutesExternal(next);
    } else {
      setLocalShowRoutes(next);
    }
  };

  const projection = useMemo(() => createSouthAsiaProjection(SVG_WIDTH, SVG_HEIGHT), []);
  const pathGenerator = useMemo(() => geoPath().projection(projection), [projection]);

  // High-resolution shaded-relief + bathymetry raster backdrop (computed once, cached)
  const reliefDataUrl = useMemo(() => {
    if (typeof document === 'undefined') return '';
    return generateSouthAsiaRelief(SVG_WIDTH, SVG_HEIGHT, {
      includeRiversInAlbedo: false,
      includeGraticuleInAlbedo: false,
    }).albedoDataUrl;
  }, []);

  const graticulePath = useMemo(() => {
    const graticule = geoGraticule().step([5, 5]).extent([
      [52, 2],
      [106, 42],
    ]);
    return pathGenerator(graticule()) ?? '';
  }, [pathGenerator]);

  // Authentic Natural Earth 1:50m coastlines & Survey of India borders
  const indiaSoiFeature = useMemo(
    () => southAsiaRaw.features.find((f) => f.properties.id === 'india_soi'),
    []
  );
  const bharatNeighborFeatures = useMemo(
    () => southAsiaRaw.features.filter((f) => f.properties.kind === 'bharat_sphere'),
    []
  );
  const landContinuousPath = useMemo(
    () => pathGenerator(southAsiaRaw.land_continuous as unknown as GeoPermissibleObjects) ?? '',
    [pathGenerator]
  );
  const bharatClipPath = useMemo(
    () => pathGenerator(southAsiaRaw.bharat_continuous as unknown as GeoPermissibleObjects) ?? '',
    [pathGenerator]
  );
  const indiaSoiPath = useMemo(
    () =>
      indiaSoiFeature
        ? (pathGenerator(indiaSoiFeature as unknown as GeoPermissibleObjects) ?? '')
        : '',
    [indiaSoiFeature, pathGenerator]
  );

  // Smooth Catmull-Rom river paths aligned to real hydrographic courses
  const riverPaths = useMemo(() => {
    return AUTHENTIC_RIVERS.map((river) => {
      const projected = river.coords
        .map((c) => projection(c))
        .filter((p): p is [number, number] => Boolean(p));
      return {
        ...river,
        d: buildSmoothSplinePath(projected),
      };
    });
  }, [projection]);

  const uttarapathaPath = useMemo(() => {
    const pts = ANCIENT_UTTARAPATHA_ROUTE.map((c) => projection(c)).filter(
      (p): p is [number, number] => Boolean(p)
    );
    return buildSmoothSplinePath(pts);
  }, [projection]);

  const activeBoundaryInfo = useMemo(() => getBoundaryLayerForYear(yearCeiling), [yearCeiling]);

  // Smooth historical era polygons (clipped neatly to real Natural Earth coastline in SVG!)
  const activeEraShapes = useMemo(() => {
    return historicalEras.features
      .filter((f) => f.properties.layer_id === activeBoundaryInfo.layerId)
      .map((feat, idx) => {
        const isModernOfficial = activeBoundaryInfo.layerId === 'era_1947_2025';
        if (isModernOfficial && indiaSoiPath) {
          return {
            key: `${feat.properties.layer_id}-${idx}`,
            d: indiaSoiPath,
            fill: feat.properties.fill,
            opacity: feat.properties.opacity,
            polity: feat.properties.polity,
            isOfficial: true,
          };
        }
        const ring = feat.geometry.coordinates[0] as [number, number][];
        const pts = ring
          .slice(0, -1)
          .map((c) => projection(c))
          .filter((p): p is [number, number] => Boolean(p));
        return {
          key: `${feat.properties.layer_id}-${idx}`,
          d: buildSmoothSplinePath(pts, true),
          fill: feat.properties.fill,
          opacity: feat.properties.opacity,
          polity: feat.properties.polity,
          isOfficial: false,
        };
      });
  }, [activeBoundaryInfo.layerId, indiaSoiPath, projection]);

  const projectedEvents = useMemo(() => {
    const placed: { event: HistoricalEvent; x: number; y: number; r: number }[] = [];
    for (const ev of events) {
      const coords = projection([ev.lng, ev.lat]);
      if (!coords) continue;
      let [x, y] = coords;
      const r = getMarkerRadius(ev.casualty_range.high, ev.is_contextual);

      let collisionCount = 0;
      for (const prev of placed) {
        const dist = Math.hypot(prev.x - x, prev.y - y);
        if (dist < 11) collisionCount += 1;
      }
      if (collisionCount > 0) {
        const angle = collisionCount * 2.15;
        const offset = 8.5 + collisionCount * 3.8;
        x += Math.cos(angle) * offset;
        y += Math.sin(angle) * offset;
      }

      placed.push({ event: ev, x, y, r });
    }

    return placed.sort((a, b) => {
      if (Boolean(a.event.is_contextual) !== Boolean(b.event.is_contextual)) {
        return a.event.is_contextual ? 1 : -1;
      }
      return b.r - a.r;
    });
  }, [events, projection]);

  const mapLabels = useMemo(() => {
    const list = showAncientGeography
      ? MAP_LABELS
      : MAP_LABELS.filter((m) => m.style === 'sea');
    return list
      .map((p) => {
        const pt = projection(p.coords);
        return pt ? { ...p, x: pt[0], y: pt[1] } : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [projection, showAncientGeography]);

  const mountainPasses = useMemo(() => {
    return MOUNTAIN_PASSES.map((p) => {
      const pt = projection(p.coords);
      return pt ? { ...p, x: pt[0], y: pt[1] } : null;
    }).filter((x): x is NonNullable<typeof x> => x !== null);
  }, [projection]);

  const projectedRoutes = useMemo(() => {
    if (!showHistoricalRoutes) return [];
    const activeRoutes = filterHistoricalRoutes(
      historicalRoutes,
      yearCeiling,
      filterByYear,
      routeCategory
    );
    return activeRoutes
      .map((route) => buildRouteSvgPath(route, (coords) => projection(coords)))
      .filter((r): r is NonNullable<typeof r> => r !== null);
  }, [showHistoricalRoutes, yearCeiling, filterByYear, routeCategory, projection]);

  const clampPan = (x: number, y: number, zoom: number) => {
    const maxPanX = ((zoom - 1) * SVG_WIDTH) / (2 * zoom) + 40;
    const maxPanY = ((zoom - 1) * SVG_HEIGHT) / (2 * zoom) + 30;
    if (zoom <= 1.01) return { x: 0, y: 0 };
    return {
      x: Math.max(-maxPanX, Math.min(maxPanX, x)),
      y: Math.max(-maxPanY, Math.min(maxPanY, y)),
    };
  };

  const handleZoomChange = (nextZoom: number) => {
    const clamped = Math.max(1, Math.min(2.8, Number(nextZoom.toFixed(2))));
    setZoomLevel(clamped);
    setPanOffset((prev) => clampPan(prev.x, prev.y, clamped));
  };

  const handleResetView = () => {
    setZoomLevel(1);
    setPanOffset({ x: 0, y: 0 });
    setFlyoverHighlightId(null);
  };

  // Focus 2D Atlas & sync timeline ceiling when stepping through Story Flyover stops
  useEffect(() => {
    if (!activeFlyoverStop) return;
    setFlyoverHighlightId(activeFlyoverStop.eventId);
    onHighlightEventId?.(activeFlyoverStop.eventId);
    onYearChange(activeFlyoverStop.yearCeiling);
    const targetPt = projection([activeFlyoverStop.focusLng, activeFlyoverStop.focusLat]);
    if (targetPt) {
      const nextZoom = activeFlyoverStop.zoom2d;
      const dx = targetPt[0] - SVG_WIDTH / 2;
      const dy = targetPt[1] - SVG_HEIGHT / 2;
      setZoomLevel(nextZoom);
      setPanOffset(clampPan(dx, dy, nextZoom));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flyoverIndex, flyoverSeq]);

  // Auto-advance Story Flyover playback
  useEffect(() => {
    if (!flyoverPlaying || flyoverIndex === null) return;
    const timer = window.setInterval(() => {
      setFlyoverIndex((prev) => {
        if (prev === null) return null;
        return (prev + 1) % STORY_FLYOVER_STOPS.length;
      });
      setFlyoverSeq((s) => s + 1);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [flyoverPlaying, flyoverIndex]);

  const handleToggleFlyover = () => {
    if (flyoverIndex !== null) {
      setFlyoverPlaying(false);
      setFlyoverIndex(null);
      setFlyoverHighlightId(null);
      onHighlightEventId?.(null);
      handleResetView();
      return;
    }
    setFlyoverIndex(0);
    setFlyoverSeq((s) => s + 1);
    setFlyoverPlaying(false);
  };

  const handleStepFlyover = (delta: number) => {
    setFlyoverIndex((prev) => {
      const cur = prev ?? 0;
      return (cur + delta + STORY_FLYOVER_STOPS.length) % STORY_FLYOVER_STOPS.length;
    });
    setFlyoverSeq((s) => s + 1);
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (zoomLevel <= 1.01) return;
    if ((e.target as HTMLElement).closest('[role="button"]')) return;
    setIsDragging(true);
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      panX: panOffset.x,
      panY: panOffset.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDragging || !dragStartRef.current || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const scaleX = SVG_WIDTH / zoomLevel / Math.max(rect.width, 1);
    const scaleY = SVG_HEIGHT / zoomLevel / Math.max(rect.height, 1);
    const dx = (e.clientX - dragStartRef.current.clientX) * scaleX;
    const dy = (e.clientY - dragStartRef.current.clientY) * scaleY;
    setPanOffset(clampPan(dragStartRef.current.panX - dx, dragStartRef.current.panY - dy, zoomLevel));
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    if (isDragging) {
      setIsDragging(false);
      dragStartRef.current = null;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer already released
      }
    }
  };

  const handleWheelZoom = (e: React.WheelEvent<SVGSVGElement>) => {
    // Only capture wheel zoom when ctrl/meta or already zoomed in, so normal page scroll stays smooth
    if (!e.ctrlKey && !e.metaKey && zoomLevel <= 1.01) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    handleZoomChange(zoomLevel + delta);
  };

  const viewBox = useMemo(() => {
    const w = SVG_WIDTH / zoomLevel;
    const h = SVG_HEIGHT / zoomLevel;
    const x = (SVG_WIDTH - w) / 2 + panOffset.x;
    const y = (SVG_HEIGHT - h) / 2 + panOffset.y;
    return `${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}`;
  }, [zoomLevel, panOffset]);

  const showModernPartitionLines = yearCeiling >= 1947;

  return (
    <section
      aria-label="Interactive Historical Map of Ancient and Undivided Bharat"
      className="bg-white border border-[#DDD7CB] rounded-sm overflow-hidden"
    >
      {/* Top Map Control Ribbon */}
      <div className="px-3.5 sm:px-4 py-2.5 border-b border-[#DDD7CB] bg-[#FAF8F4] flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {/* 2D Atlas / 3D Relief Segmented Switcher */}
          <div
            role="group"
            aria-label="Map projection dimension"
            className="inline-flex items-center p-0.5 bg-[#E6E0D3] rounded border border-[#C9C1B1]"
          >
            <button
              type="button"
              data-testid="map-mode-2d"
              onClick={() => setMapDimension('2d')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-xs transition-colors whitespace-nowrap shrink-0 ${
                mapDimension === '2d'
                  ? 'bg-[#1C1917] text-[#F8F6F1] shadow-xs'
                  : 'text-[#44403C] hover:text-[#1C1917]'
              }`}
            >
              <MapIcon className="w-3 h-3" aria-hidden="true" />
              {t.map2dAtlas}
            </button>
            <button
              type="button"
              data-testid="map-mode-3d"
              onClick={() => setMapDimension('3d')}
              className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-xs transition-colors whitespace-nowrap shrink-0 ${
                mapDimension === '3d'
                  ? 'bg-[#1C1917] text-[#F8F6F1] shadow-xs'
                  : 'text-[#44403C] hover:text-[#1C1917]'
              }`}
            >
              <Box className="w-3 h-3" aria-hidden="true" />
              {t.map3dRelief}
            </button>
          </div>

          <button
            type="button"
            data-testid="toggle-story-flyover"
            onClick={handleToggleFlyover}
            aria-pressed={flyoverIndex !== null}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded border transition-colors whitespace-nowrap shrink-0 ${
              flyoverIndex !== null
                ? 'bg-[#7C2D12] border-[#7C2D12] text-[#F8F6F1]'
                : 'bg-[#F4EAE1] border-[#C99B7B] text-[#7C2D12] hover:bg-[#EBDBD0]'
            }`}
          >
            <Navigation className="w-3 h-3" aria-hidden="true" />
            {flyoverIndex !== null ? t.flyoverExit : t.flyoverButton}
          </button>

          {/* Visualization Mode Segmented Control */}
          <div
            role="group"
            aria-label="Map visualization mode"
            className="inline-flex items-center p-0.5 bg-[#EFECE4] rounded border border-[#DDD7CB]"
          >
            <button
              type="button"
              onClick={() => setVizMode('markers')}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-xs transition-colors whitespace-nowrap shrink-0 ${
                vizMode === 'markers'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <MapPin className="w-3 h-3" aria-hidden="true" />
              {t.modeMarkers}
            </button>
            <button
              type="button"
              onClick={() => setVizMode('heatmap')}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-xs transition-colors whitespace-nowrap shrink-0 ${
                vizMode === 'heatmap'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <Flame className="w-3 h-3" aria-hidden="true" />
              {t.modeHeatmap}
            </button>
          </div>

          <button
            type="button"
            data-testid="toggle-ancient-layer"
            onClick={() => setShowAncientGeography((v) => !v)}
            aria-pressed={showAncientGeography}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
              showAncientGeography
                ? 'bg-[#EFECE4] border-[#C7BFA9] text-[#1C1917]'
                : 'bg-white border-[#DDD7CB] text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            <Compass className="w-3 h-3" aria-hidden="true" />
            {showAncientGeography ? t.ancientOn : t.ancientOff}
          </button>

          <button
            type="button"
            data-testid="toggle-routes-layer"
            onClick={toggleHistoricalRoutes}
            aria-pressed={showHistoricalRoutes}
            className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
              showHistoricalRoutes
                ? 'bg-[#F4EAE1] border-[#C99B7B] text-[#7C2D12]'
                : 'bg-white border-[#DDD7CB] text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            <Route className="w-3 h-3" aria-hidden="true" />
            {showHistoricalRoutes ? t.routesOn : t.routesOff}
          </button>

          {showHistoricalRoutes && (
            <div
              role="group"
              aria-label="Filter animated map routes"
              className="inline-flex items-center p-0.5 bg-[#EFECE4] rounded border border-[#DDD7CB]"
            >
              {(
                [
                  { id: 'all', label: t.routeFilterAll },
                  { id: 'campaign', label: t.routeFilterCampaigns },
                  { id: 'exodus', label: t.routeFilterExodus },
                ] as { id: 'all' | RouteCategory; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`route-filter-${opt.id}`}
                  onClick={() => setRouteCategory(opt.id)}
                  className={`px-1.5 py-0.5 text-[11px] font-medium rounded-xs transition-colors whitespace-nowrap ${
                    routeCategory === opt.id
                      ? 'bg-white text-[#1C1917] shadow-xs'
                      : 'text-[#57534E] hover:text-[#1C1917]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {mapDimension === '2d' && (
            <button
              type="button"
              onClick={() => setShowEraBoundaries((v) => !v)}
              aria-pressed={showEraBoundaries}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
                showEraBoundaries
                  ? 'bg-[#EFECE4] border-[#C7BFA9] text-[#1C1917]'
                  : 'bg-white border-[#DDD7CB] text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <Layers className="w-3.5 h-3.5" aria-hidden="true" />
              {showEraBoundaries ? t.boundariesOn : t.boundariesOff}
            </button>
          )}
        </div>

        {/* Record Count & 2D Zoom Controls */}
        <div className="flex items-center gap-1.5">
          <span
            data-testid="map-visible-count"
            className="text-xs font-mono tabular-nums text-[#57534E] mr-1"
          >
            {events.length} {events.length === 1 ? t.recordsSingular : t.recordsPlural}
          </span>
          {mapDimension === '2d' && (
            <>
              <button
                type="button"
                onClick={() => handleZoomChange(zoomLevel + 0.35)}
                aria-label="Zoom in map"
                className="p-1.5 border border-[#DDD7CB] bg-white hover:bg-[#EFECE4] rounded-sm text-[#1C1917] transition-colors"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleZoomChange(zoomLevel - 0.35)}
                aria-label="Zoom out map"
                className="p-1.5 border border-[#DDD7CB] bg-white hover:bg-[#EFECE4] rounded-sm text-[#1C1917] transition-colors"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleResetView}
                aria-label="Reset map zoom"
                className="p-1.5 border border-[#DDD7CB] bg-white hover:bg-[#EFECE4] rounded-sm text-[#1C1917] transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Cartographic Viewport: 2D Shaded-Relief SVG Atlas OR 3D Three.js Relief */}
      {mapDimension === '3d' ? (
        <Suspense
          fallback={
            <div className="w-full h-[460px] sm:h-[550px] lg:h-[590px] bg-[#DCE4EE] flex items-center justify-center">
              <div className="text-center space-y-1.5">
                <p className="font-serif text-lg font-semibold text-[#1C1917]">
                  Sculpting 3D Topographic Relief…
                </p>
                <p className="text-xs font-mono text-[#57534E]">
                  Projecting Natural Earth coastlines &amp; Himalayan heightfield
                </p>
              </div>
            </div>
          }
        >
          <HistoricalMap3D
            events={events}
            lang={lang}
            yearCeiling={yearCeiling}
            filterByYear={filterByYear}
            showRoutes={showHistoricalRoutes}
            routeCategory={routeCategory}
            vizMode={vizMode}
            showAncientGeography={showAncientGeography}
            selectedEventId={flyoverHighlightId ?? selectedEventId}
            flyoverFocus={flyoverFocus}
            onSelectEvent={onSelectEvent}
            onSelectEventById={onSelectEventById}
          />
        </Suspense>
      ) : (
        <div className="relative bg-[#C5D5E6] w-full overflow-hidden">
          <svg
            ref={svgRef}
            data-testid="historical-map-svg"
            viewBox={viewBox}
            onPointerDown={handleSvgPointerDown}
            onPointerMove={handleSvgPointerMove}
            onPointerUp={handleSvgPointerUp}
            onPointerCancel={handleSvgPointerUp}
            onWheel={handleWheelZoom}
            className={`w-full h-[460px] sm:h-[550px] lg:h-[590px] block select-none ${
              zoomLevel > 1.01
                ? isDragging
                  ? 'cursor-grabbing'
                  : 'cursor-grab'
                : 'cursor-default'
            }`}
            role="img"
            aria-label={`Authenticated Natural Earth and Survey of India historical map of Ancient and Undivided Bharat showing ${events.length} documented records up to ${yearCeiling} CE`}
          >
            <defs>
              <radialGradient id="heatPlumeTargeted" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#9A3412" stopOpacity="0.52" />
                <stop offset="50%" stopColor="#B45309" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#B45309" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="heatPlumeBroad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#78350F" stopOpacity="0.46" />
                <stop offset="50%" stopColor="#A16207" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#A16207" stopOpacity="0" />
              </radialGradient>
              <clipPath id="bharat-land-clip">
                <path d={bharatClipPath} />
                {indiaSoiPath && <path d={indiaSoiPath} />}
              </clipPath>
              <clipPath id="map-frame-clip">
                <rect x="0" y="0" width={SVG_WIDTH} height={SVG_HEIGHT} />
              </clipPath>
            </defs>

            <g clipPath="url(#map-frame-clip)">
              {/* Authentic Baked Shaded-Relief + Ocean Bathymetry Raster Backdrop */}
              {reliefDataUrl ? (
                <image
                  href={reliefDataUrl}
                  x="0"
                  y="0"
                  width={SVG_WIDTH}
                  height={SVG_HEIGHT}
                  preserveAspectRatio="none"
                />
              ) : (
                <rect x="0" y="0" width={SVG_WIDTH} height={SVG_HEIGHT} fill="#DCE3EC" />
              )}

              {/* Subtle Cartographic Graticule */}
              <path
                d={graticulePath}
                fill="none"
                stroke="#64748B"
                strokeOpacity="0.2"
                strokeWidth="0.6"
                strokeDasharray="2 4"
              />

              {/* Historical Era Approximate Political Boundary Overlay (clipped neatly to real coastlines) */}
              {showEraBoundaries && (
                <g aria-label="Approximate historical era boundaries" clipPath="url(#bharat-land-clip)">
                  {activeEraShapes.map((shape) => (
                    <path
                      key={shape.key}
                      d={shape.d}
                      fill={shape.fill}
                      fillOpacity={shape.opacity * 1.15}
                      stroke={shape.fill}
                      strokeOpacity={0.58}
                      strokeWidth={shape.isOfficial ? 1.5 : 1.35}
                      strokeDasharray={shape.isOfficial ? undefined : '5 3.5'}
                      strokeLinejoin="round"
                    />
                  ))}
                </g>
              )}

              {/* Continuous Natural Earth 1:50m Physical Coastlines */}
              <path
                d={landContinuousPath}
                fill="none"
                stroke="#4B6074"
                strokeWidth="0.95"
                strokeOpacity="0.62"
                strokeLinejoin="round"
                pointerEvents="none"
              />

              {/* Subtle Neighboring Undisputed Borders (stronger in post-1947 view, faint in ancient eras) */}
              <g pointerEvents="none" aria-label="Subcontinent international reference borders">
                {bharatNeighborFeatures.map((feat) => {
                  const d = pathGenerator(feat as unknown as GeoPermissibleObjects) ?? '';
                  return (
                    <path
                      key={feat.properties.id}
                      d={d}
                      fill="none"
                      stroke="#5C5042"
                      strokeWidth={showModernPartitionLines ? 0.85 : 0.45}
                      strokeOpacity={showModernPartitionLines ? 0.48 : 0.22}
                      strokeDasharray={showModernPartitionLines ? '3 2' : '2 4'}
                      strokeLinejoin="round"
                    />
                  );
                })}
              </g>

              {/* Official Survey of India Republic of India Boundary (Always intact: J&K, Ladakh & Arunachal Pradesh) */}
              {indiaSoiPath && (
                <path
                  d={indiaSoiPath}
                  fill="none"
                  stroke="#362A20"
                  strokeWidth={showModernPartitionLines ? 1.5 : 1.05}
                  strokeOpacity={showModernPartitionLines ? 0.82 : 0.48}
                  strokeLinejoin="round"
                  pointerEvents="none"
                />
              )}

              {/* Authentic Meandering River Courses & Ancient Sarasvati Paleochannel */}
              <g aria-label="Major rivers" pointerEvents="none">
                {riverPaths.map((river) => {
                  if (river.ancient && !showAncientGeography) return null;
                  return (
                    <path
                      key={river.id}
                      d={river.d}
                      fill="none"
                      stroke={river.ancient ? '#5C7E9E' : '#4E7AA3'}
                      strokeWidth={river.ancient ? 1.15 : river.major ? 1.6 : 0.95}
                      strokeDasharray={river.ancient ? '3.5 3' : undefined}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeOpacity={river.ancient ? 0.72 : river.major ? 0.82 : 0.62}
                    />
                  );
                })}
              </g>

              {/* Ancient Uttarapatha Corridor & Mountain Passes */}
              {showAncientGeography && (
                <g aria-label="Ancient corridors and passes" pointerEvents="none">
                  <path
                    d={uttarapathaPath}
                    fill="none"
                    stroke="#6B3A18"
                    strokeWidth={1.15}
                    strokeDasharray="2 4"
                    strokeOpacity={0.48}
                    strokeLinecap="round"
                  />

                  {mountainPasses.map((pass) => (
                    <g key={pass.name} transform={`translate(${pass.x.toFixed(1)}, ${pass.y.toFixed(1)})`}>
                      <polygon
                        points="0,-4.5 4.2,3 -4.2,3"
                        fill="#44403C"
                        stroke="#FAF7F0"
                        strokeWidth="0.7"
                      />
                      <text
                        x={pass.align === 'start' ? 6 : -6}
                        y={2.5}
                        textAnchor={pass.align === 'start' ? 'start' : 'end'}
                        style={{ paintOrder: 'stroke' }}
                        stroke="#FAF7F0"
                        strokeWidth="2.8"
                        strokeOpacity="0.88"
                        className="fill-[#3F362E] text-[7.5px] font-mono font-medium"
                      >
                        {pass.name}
                      </text>
                    </g>
                  ))}
                </g>
              )}

              {/* Geographic & Ancient Bharat Janapada Typography with Parchment Halos */}
              <g pointerEvents="none">
                {mapLabels.map((lbl) => (
                  <text
                    key={lbl.label}
                    x={lbl.x}
                    y={lbl.y}
                    textAnchor="middle"
                    style={{ paintOrder: 'stroke' }}
                    stroke={lbl.style === 'sea' ? '#C7D6E6' : '#F6F1E6'}
                    strokeWidth={lbl.style === 'sea' ? 2.4 : 2.8}
                    strokeOpacity={0.78}
                    className={
                      lbl.style === 'sea'
                        ? 'fill-[#415A77] text-[9.5px] font-serif italic tracking-[0.26em]'
                        : lbl.style === 'mountain'
                          ? 'fill-[#594B3B] text-[7.5px] font-sans font-semibold tracking-[0.22em]'
                          : 'fill-[#4D4237] text-[8.5px] font-serif font-semibold tracking-[0.14em]'
                    }
                  >
                    {lbl.label}
                  </text>
                ))}
              </g>

              {/* Heatmap Mode Plumes */}
              {vizMode === 'heatmap' && (
                <g aria-label="Density heatmap overlay">
                  {projectedEvents
                    .filter((p) => !p.event.is_contextual)
                    .map(({ event, x, y, r }) => {
                      const plumeR = r * 4.4;
                      const fillId =
                        event.target_scope === 'Hindus specifically targeted'
                          ? 'url(#heatPlumeTargeted)'
                          : 'url(#heatPlumeBroad)';
                      return (
                        <circle
                          key={`heat-${event.id}`}
                          cx={x}
                          cy={y}
                          r={plumeR}
                          fill={fillId}
                          pointerEvents="none"
                        />
                      );
                    })}
                </g>
              )}

              {/* Animated Campaign & Exodus Historical Routes Layer */}
              {showHistoricalRoutes && projectedRoutes.length > 0 && (
                <g
                  data-testid="animated-routes-layer"
                  aria-label="Animated documented campaign and exodus routes"
                >
                  {projectedRoutes.map(
                    ({ route, svgPath, startPoint, endPoint, arrowAngleDeg }, idx) => {
                      const isCampaign = route.category === 'campaign';
                      const isHovered = hoveredRoute?.id === route.id;
                      const strokeColor = isCampaign ? '#9A3412' : '#1E3A8A';
                      const pathId = `route-motion-${route.id}`;

                      return (
                        <g
                          key={route.id}
                          role="button"
                          tabIndex={0}
                          aria-label={`${route.name} (${route.start_year}–${route.end_year} CE)`}
                          onMouseEnter={() => {
                            setHoveredEvent(null);
                            setHoveredRoute(route);
                          }}
                          onMouseLeave={() =>
                            setHoveredRoute((prev) => (prev?.id === route.id ? null : prev))
                          }
                          onClick={() => {
                            if (onSelectEventById) {
                              onSelectEventById(route.linked_event_id);
                            } else {
                              const found = events.find((e) => e.id === route.linked_event_id);
                              if (found) onSelectEvent(found);
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              if (onSelectEventById) {
                                onSelectEventById(route.linked_event_id);
                              }
                            }
                          }}
                          className="cursor-pointer focus:outline-none"
                        >
                          <path d={svgPath} fill="none" stroke="transparent" strokeWidth={12} />
                          {/* Crisp parchment halo */}
                          <path
                            d={svgPath}
                            fill="none"
                            stroke="#FAF7F0"
                            strokeWidth={isHovered ? 4.8 : 3.2}
                            strokeOpacity={0.82}
                            strokeLinecap="round"
                          />
                          {/* Smooth dashed animated trajectory */}
                          <path
                            id={pathId}
                            d={svgPath}
                            fill="none"
                            stroke={strokeColor}
                            strokeWidth={isHovered ? 2.75 : 1.85}
                            strokeOpacity={isHovered ? 1 : 0.85}
                            strokeDasharray={isCampaign ? '7 5' : '4 4'}
                            strokeLinecap="round"
                            className="animate-route-flow"
                          />
                          {/* Smooth traveling directional beacon */}
                          {!prefersReducedMotion && (
                            <circle r={isHovered ? 4 : 3.1} fill={strokeColor} stroke="#FAF7F0" strokeWidth={1}>
                              <animateMotion
                                dur={`${isCampaign ? 5.2 + (idx % 3) * 0.8 : 6.0 + (idx % 3) * 0.7}s`}
                                repeatCount="indefinite"
                                path={svgPath}
                              />
                            </circle>
                          )}
                          {/* Origin anchor */}
                          <circle
                            cx={startPoint[0]}
                            cy={startPoint[1]}
                            r={isHovered ? 3.9 : 2.7}
                            fill={strokeColor}
                            stroke="#FFFFFF"
                            strokeWidth={0.95}
                          />
                          {/* Terminal directional arrowhead */}
                          <polygon
                            points="-6.5,-3.6 1.8,0 -6.5,3.6"
                            fill={strokeColor}
                            stroke="#FAF7F0"
                            strokeWidth="0.6"
                            transform={`translate(${endPoint[0].toFixed(1)}, ${endPoint[1].toFixed(1)}) rotate(${arrowAngleDeg.toFixed(1)})`}
                          />
                        </g>
                      );
                    }
                  )}
                </g>
              )}

              {/* Event Markers (Scale-proportioned crisp interactive markers) */}
              <g aria-label="Documented historical event markers">
                {projectedEvents.map(({ event, x, y, r }) => {
                  const isSelected =
                    selectedEventId === event.id || flyoverHighlightId === event.id;
                  const isHovered = hoveredEvent?.id === event.id;
                  const isContextual = Boolean(event.is_contextual);
                  const isTargeted = event.target_scope === 'Hindus specifically targeted';
                  const displayRadius = vizMode === 'heatmap' ? Math.max(4.5, r * 0.55) : r;

                  return (
                    <g
                      key={event.id}
                      transform={`translate(${x.toFixed(1)}, ${y.toFixed(1)})`}
                      role="button"
                      tabIndex={0}
                      aria-label={`${event.title} (${event.date_display}, ${event.place})`}
                      onClick={() => onSelectEvent(event)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectEvent(event);
                        }
                      }}
                      onMouseEnter={() => {
                        setHoveredRoute(null);
                        setHoveredEvent(event);
                      }}
                      onMouseLeave={() =>
                        setHoveredEvent((prev) => (prev?.id === event.id ? null : prev))
                      }
                      onFocus={() => setHoveredEvent(event)}
                      onBlur={() =>
                        setHoveredEvent((prev) => (prev?.id === event.id ? null : prev))
                      }
                      className="cursor-pointer focus:outline-none"
                    >
                      {(isSelected || isHovered) && (
                        <circle
                          r={displayRadius + 5}
                          fill="none"
                          stroke={isContextual ? '#1E3A8A' : '#7C2D12'}
                          strokeWidth={1.8}
                          strokeOpacity={0.9}
                        />
                      )}

                      {isContextual ? (
                        <polygon
                          points={`0,${-displayRadius} ${displayRadius},0 0,${displayRadius} ${-displayRadius},0`}
                          fill="#1E3A8A"
                          fillOpacity={0.94}
                          stroke="#FAF7F0"
                          strokeWidth={1.4}
                        />
                      ) : isTargeted ? (
                        <circle
                          r={displayRadius}
                          fill="#9A3412"
                          fillOpacity={0.86}
                          stroke="#FAF7F0"
                          strokeWidth={1.35}
                        />
                      ) : (
                        <>
                          <circle
                            r={displayRadius}
                            fill="#78350F"
                            fillOpacity={0.26}
                            stroke="#78350F"
                            strokeWidth={2}
                          />
                          <circle r={Math.max(2.6, displayRadius * 0.36)} fill="#78350F" />
                        </>
                      )}
                    </g>
                  );
                })}
              </g>

              {/* Archival Compass Rose & Scale Bar (Fixed cleanly inside right ocean margins) */}
              <g transform="translate(922, 60)" pointerEvents="none" opacity={0.8}>
                <circle r="20" fill="#FAF7F0" fillOpacity="0.55" stroke="#475569" strokeWidth="0.75" />
                <circle r="16" fill="none" stroke="#64748B" strokeWidth="0.4" strokeDasharray="1.5 2" />
                <polygon points="0,-16 3.2,-3 0,-5.5 -3.2,-3" fill="#334155" />
                <polygon points="0,16 2.8,3.5 0,5.5 -2.8,3.5" fill="#94A3B8" />
                <line x1="-15" y1="0" x2="15" y2="0" stroke="#475569" strokeWidth="0.6" />
                <text
                  y="-24"
                  textAnchor="middle"
                  className="fill-[#334155] text-[8.5px] font-serif font-bold"
                >
                  N
                </text>
              </g>

              <g transform="translate(866, 672)" pointerEvents="none" opacity={0.88}>
                <line x1="0" y1="0" x2="88" y2="0" stroke="#334155" strokeWidth="1.3" />
                <line x1="0" y1="-3.5" x2="0" y2="3.5" stroke="#334155" strokeWidth="1.3" />
                <line x1="44" y1="-2.2" x2="44" y2="2.2" stroke="#334155" strokeWidth="1" />
                <line x1="88" y1="-3.5" x2="88" y2="3.5" stroke="#334155" strokeWidth="1.3" />
                <text x="0" y="-6.5" className="fill-[#334155] text-[8px] font-mono">
                  0
                </text>
                <text x="88" y="-6.5" textAnchor="end" className="fill-[#334155] text-[8px] font-mono">
                  500 km
                </text>
              </g>
            </g>
          </svg>

          {/* Floating Archival Hover Readout (Event or Historical Route) */}
          {(hoveredEvent || hoveredRoute) && (
            <div
              role="status"
              className="pointer-events-none absolute top-4 left-4 max-w-xs sm:max-w-sm bg-[#FAF8F4]/96 border border-[#C9C1B1] p-3.5 shadow-sm rounded-sm"
            >
              {hoveredEvent ? (
                <>
                  <div className="text-[11px] font-mono text-[#78716C] flex items-center gap-1.5 flex-wrap">
                    <span>{hoveredEvent.date_display}</span>
                    <span aria-hidden="true">·</span>
                    <span>{getRegionLabel(hoveredEvent.region, lang)}</span>
                  </div>
                  <p className="font-serif text-base font-semibold text-[#1C1917] mt-1 leading-snug">
                    {lang === 'hi' ? hoveredEvent.title_hi : hoveredEvent.title}
                  </p>
                  <div className="mt-2 pt-2 border-t border-[#EFECE4] text-xs text-[#57534E] space-y-0.5">
                    <div>
                      <span className="text-[#78716C]">{t.scopeLabelShort} </span>
                      <span className="font-medium text-[#1C1917]">{hoveredEvent.target_scope}</span>
                    </div>
                    <div>
                      <span className="text-[#78716C]">{t.scaleLabelShort} </span>
                      <span className="font-mono tabular-nums text-[#1C1917]">
                        {formatCasualtyRange(
                          hoveredEvent.casualty_range.low,
                          hoveredEvent.casualty_range.high
                        )}
                      </span>
                    </div>
                    <div>
                      <span className="text-[#78716C]">{t.confidenceLabelShort} </span>
                      <span>{CONFIDENCE_LABELS[hoveredEvent.confidence][lang]}</span>
                    </div>
                  </div>
                </>
              ) : (
                hoveredRoute && (
                  <>
                    <div className="text-[11px] font-mono text-[#78716C] flex items-center gap-1.5 flex-wrap">
                      <span
                        className={
                          hoveredRoute.category === 'campaign'
                            ? 'text-[#9A3412] font-semibold'
                            : 'text-[#1E3A8A] font-semibold'
                        }
                      >
                        {hoveredRoute.category === 'campaign'
                          ? 'Campaign Corridor'
                          : 'Exodus / Displacement Flow'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {hoveredRoute.start_year}–{hoveredRoute.end_year} CE
                      </span>
                    </div>
                    <p className="font-serif text-base font-semibold text-[#1C1917] mt-1 leading-snug">
                      {lang === 'hi' ? hoveredRoute.name_hi : hoveredRoute.name}
                    </p>
                    <p className="text-xs text-[#44403C] mt-1.5 leading-relaxed">
                      {hoveredRoute.summary}
                    </p>
                    <div className="mt-2 pt-2 border-t border-[#EFECE4] text-[11px] text-[#57534E]">
                      <span className="font-mono text-[#78716C]">Source: </span>
                      {hoveredRoute.primary_source_note}
                    </div>
                  </>
                )
              )}
            </div>
          )}

          {zoomLevel > 1.01 && (
            <div className="pointer-events-none absolute bottom-2.5 left-3 px-2.5 py-1 bg-[#FAF8F4]/95 border border-[#D4CCC0] rounded-xs text-[10px] font-mono text-[#57534E]">
              {zoomLevel.toFixed(1)}× · {t.dragToPan}
            </div>
          )}
        </div>
      )}

      {/* Synced Story Flyover Bar (Solid parchment panel outside WebGL viewport) */}
      {activeFlyoverStop && flyoverIndex !== null && (
        <div
          data-testid="story-flyover-bar"
          className="px-4 py-3 border-t border-[#C99B7B] bg-[#F6EFE6] flex flex-col lg:flex-row lg:items-center justify-between gap-3"
        >
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#7C2D12]">
              <span className="font-semibold uppercase tracking-wider">{t.flyoverLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {flyoverIndex + 1} / {STORY_FLYOVER_STOPS.length}
              </span>
              {activeFlyoverSource && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="px-1.5 py-0.5 text-[10px] bg-white border border-[#D6C7B2] text-[#44403C] rounded-xs">
                    {SOURCE_RELIABILITY_META[activeFlyoverSource.reliability][lang]}
                  </span>
                </>
              )}
            </div>
            <h3 className="font-serif text-base font-semibold text-[#1C1917] leading-snug">
              {lang === 'hi' ? activeFlyoverStop.titleHi : activeFlyoverStop.titleEn}
            </h3>
            <p className="text-xs text-[#44403C] leading-relaxed max-w-2xl">
              {lang === 'hi' ? activeFlyoverStop.captionHi : activeFlyoverStop.captionEn}{' '}
              <span className="text-[#78716C] font-mono text-[10.5px]">
                — {t.sourceLabelShort} {activeFlyoverStop.sourceCredit}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => handleStepFlyover(-1)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium border border-[#D6C7B2] bg-white hover:bg-[#EFECE4] text-[#1C1917] rounded-xs whitespace-nowrap"
            >
              <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
              {t.flyoverPrev}
            </button>
            <button
              type="button"
              onClick={() => setFlyoverPlaying((p) => !p)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium bg-[#1C1917] hover:bg-[#7C2D12] text-[#F8F6F1] rounded-xs whitespace-nowrap"
            >
              {flyoverPlaying ? (
                <>
                  <Pause className="w-3 h-3" aria-hidden="true" />
                  {t.flyoverPause}
                </>
              ) : (
                <>
                  <Play className="w-3 h-3" aria-hidden="true" />
                  {t.flyoverPlay}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleStepFlyover(1)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium border border-[#D6C7B2] bg-white hover:bg-[#EFECE4] text-[#1C1917] rounded-xs whitespace-nowrap"
            >
              {t.flyoverNext}
              <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (onSelectEventById) {
                  onSelectEventById(activeFlyoverStop.eventId);
                } else {
                  const found = events.find((e) => e.id === activeFlyoverStop.eventId);
                  if (found) onSelectEvent(found);
                }
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium bg-[#7C2D12] hover:bg-[#9A3412] text-white rounded-xs whitespace-nowrap"
            >
              <FileText className="w-3 h-3" aria-hidden="true" />
              {t.flyoverInspect}
            </button>
            <button
              type="button"
              onClick={handleToggleFlyover}
              aria-label={t.flyoverExit}
              className="p-1.5 text-[#57534E] hover:text-[#1C1917] hover:bg-[#E7DDD0] rounded-xs"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Unobstructed Horizontal Cartographic Key Strip (Zero coastline overlap!) */}
      <div className="px-4 py-2.5 border-t border-[#E5DFD3] bg-white flex flex-wrap items-center gap-x-5 gap-y-1.5 text-[11px] text-[#44403C]">
        <span className="font-semibold text-[#1C1917] shrink-0">{t.keyLabel}</span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#9A3412] shrink-0" aria-hidden="true" />
          {t.keyTargeted}
        </span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span
            className="inline-block w-2.5 h-2.5 rounded-full border-2 border-[#78350F] bg-[#78350F]/25 shrink-0"
            aria-hidden="true"
          />
          {t.keyBroad}
        </span>
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <span className="inline-block w-2 h-2 rotate-45 bg-[#1E3A8A] shrink-0" aria-hidden="true" />
          {t.keyContextual}
        </span>
        {showHistoricalRoutes && (
          <>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span
                className="inline-block w-3.5 border-t-2 border-dashed border-[#9A3412] shrink-0"
                aria-hidden="true"
              />
              {t.keyCampaign}
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <span
                className="inline-block w-3.5 border-t-2 border-dotted border-[#1E3A8A] shrink-0"
                aria-hidden="true"
              />
              {t.keyExodus}
            </span>
          </>
        )}
        {showAncientGeography && mapDimension === '2d' && (
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span
              className="inline-block w-3 border-t border-dashed border-[#6B3A18] shrink-0"
              aria-hidden="true"
            />
            {t.keyUttarapatha}
          </span>
        )}
      </div>

      {/* Year Slider & Chronological Spread Controls */}
      <div className="px-4 sm:px-6 py-4 border-t border-[#DDD7CB] bg-[#FAF8F4]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-3">
          <div>
            <div className="text-xs text-[#57534E] font-medium flex flex-wrap items-center gap-2">
              <span>{t.yearSliderLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#7C2D12] font-semibold">
                {filterByYear
                  ? `${t.upToYear} ${yearCeiling} CE`
                  : `${t.allYears} (Boundary: ${yearCeiling} CE)`}
              </span>
            </div>
            <p className="text-xs text-[#78716C] mt-0.5">{activeBoundaryInfo.eraCaption}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-2 text-xs text-[#44403C] cursor-pointer">
              <input
                type="checkbox"
                checked={filterByYear}
                onChange={(e) => onToggleFilterByYear(e.target.checked)}
                className="accent-[#7C2D12] w-3.5 h-3.5"
              />
              <span>{t.filterToSliderYear}</span>
            </label>

            <button
              type="button"
              onClick={onTogglePlaySpread}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1C1917] text-[#F8F6F1] hover:bg-[#7C2D12] rounded-sm transition-colors whitespace-nowrap shrink-0"
            >
              {isPlayingSpread ? (
                <>
                  <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.pauseSpread}
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.playSpread}
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-mono tabular-nums text-[#57534E] shrink-0">700 CE</span>
          <input
            type="range"
            min={700}
            max={2025}
            step={5}
            value={yearCeiling}
            aria-label="Historical year timeline slider from 700 CE to 2025 CE"
            onChange={(e) => onYearChange(Number(e.target.value))}
            className="archival-slider w-full"
          />
          <span className="text-xs font-mono tabular-nums text-[#57534E] shrink-0">2025 CE</span>
        </div>

        {/* Boundary Source Disclaimer */}
        <div className="mt-3 pt-2.5 border-t border-[#E5DFD3] flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] text-[#78716C]">
          <span>
            Natural Earth 1:50m physical relief &amp; coastlines · {t.boundaryNotice}
          </span>
          <span className="font-mono shrink-0">{activeBoundaryInfo.sourceLabel}</span>
        </div>
      </div>
    </section>
  );
}
