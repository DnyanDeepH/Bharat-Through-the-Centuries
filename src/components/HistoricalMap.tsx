import { useMemo, useState } from 'react';
import { geoGraticule, geoMercator, geoPath } from 'd3-geo';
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
} from 'lucide-react';
import subcontinentBase from '../data/boundaries/subcontinent_base.json';
import historicalEras from '../data/boundaries/historical_eras.json';
import type { HistoricalEvent, Language } from '../types/archive';
import {
  CONFIDENCE_LABELS,
  formatCasualtyRange,
  getMarkerRadius,
  getRegionLabel,
} from '../lib/constants';
import { getBoundaryLayerForYear } from '../lib/filters';
import { UI_STRINGS } from '../lib/i18n';

interface HistoricalMapProps {
  events: HistoricalEvent[];
  lang: Language;
  yearCeiling: number;
  filterByYear: boolean;
  onYearChange: (year: number) => void;
  onToggleFilterByYear: (enabled: boolean) => void;
  isPlayingSpread: boolean;
  onTogglePlaySpread: () => void;
  selectedEventId: string | null;
  onSelectEvent: (event: HistoricalEvent) => void;
}

const SVG_WIDTH = 980;
const SVG_HEIGHT = 700;

export function HistoricalMap({
  events,
  lang,
  yearCeiling,
  filterByYear,
  onYearChange,
  onToggleFilterByYear,
  isPlayingSpread,
  onTogglePlaySpread,
  selectedEventId,
  onSelectEvent,
}: HistoricalMapProps) {
  const t = UI_STRINGS[lang];
  const [vizMode, setVizMode] = useState<'markers' | 'heatmap'>('markers');
  const [showEraBoundaries, setShowEraBoundaries] = useState(true);
  const [showAncientGeography, setShowAncientGeography] = useState(true);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [hoveredEvent, setHoveredEvent] = useState<HistoricalEvent | null>(null);

  const projection = useMemo(() => {
    return geoMercator()
      .center([79.5, 22.4])
      .scale(1050)
      .translate([SVG_WIDTH / 2, SVG_HEIGHT / 2]);
  }, []);

  const pathGenerator = useMemo(() => geoPath().projection(projection), [projection]);

  const graticulePath = useMemo(() => {
    const graticule = geoGraticule().step([5, 5]).extent([
      [52, 2],
      [106, 42],
    ]);
    return pathGenerator(graticule()) ?? '';
  }, [pathGenerator]);

  const baseCountries = useMemo(
    () => subcontinentBase.features.filter((f) => f.properties.kind === 'country'),
    []
  );

  const baseRivers = useMemo(
    () => subcontinentBase.features.filter((f) => f.properties.kind === 'river'),
    []
  );

  const ancientRivers = useMemo(
    () => subcontinentBase.features.filter((f) => f.properties.kind === 'ancient_river'),
    []
  );

  const mountainRanges = useMemo(
    () => subcontinentBase.features.filter((f) => f.properties.kind === 'mountain_range'),
    []
  );

  const ancientRoutes = useMemo(
    () => subcontinentBase.features.filter((f) => f.properties.kind === 'ancient_route'),
    []
  );

  const activeBoundaryInfo = useMemo(() => getBoundaryLayerForYear(yearCeiling), [yearCeiling]);

  const activeEraFeatures = useMemo(() => {
    return historicalEras.features.filter(
      (f) => f.properties.layer_id === activeBoundaryInfo.layerId
    );
  }, [activeBoundaryInfo.layerId]);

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
        if (dist < 10) collisionCount += 1;
      }
      if (collisionCount > 0) {
        const angle = collisionCount * 2.1;
        const offset = 8 + collisionCount * 3.5;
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
    const modernAndSeas: { label: string; coords: [number, number]; style: 'sea' | 'ancient' | 'mountain' }[] = [
      { label: 'ARABIAN SEA', coords: [64.8, 15.2], style: 'sea' },
      { label: 'BAY OF BENGAL', coords: [88.2, 14.5], style: 'sea' },
      { label: 'INDIAN OCEAN', coords: [77.5, 5.2], style: 'sea' },
      { label: 'HIMAVAT · HIMALAYAS', coords: [83.2, 29.8], style: 'mountain' },
      { label: 'HINDU KUSH', coords: [68.8, 36.1], style: 'mountain' },
      { label: 'VINDHYA', coords: [77.8, 22.8], style: 'mountain' },
      { label: 'SAHYADRI', coords: [74.4, 15.8], style: 'mountain' },
    ];

    const ancientJanapadas: { label: string; coords: [number, number]; style: 'ancient' }[] = [
      { label: 'GANDHARA', coords: [66.2, 33.4], style: 'ancient' },
      { label: 'KASHMIRA', coords: [75.8, 35.1], style: 'ancient' },
      { label: 'SAPTA-SINDHU', coords: [72.2, 31.2], style: 'ancient' },
      { label: 'SINDHU-SAUVIRA', coords: [68.3, 26.2], style: 'ancient' },
      { label: 'MARUSTHALI', coords: [71.8, 26.9], style: 'ancient' },
      { label: 'ARYAVARTA', coords: [79.8, 27.6], style: 'ancient' },
      { label: 'SAURASHTRA', coords: [70.7, 21.8], style: 'ancient' },
      { label: 'AVANTI / MALWA', coords: [75.8, 23.6], style: 'ancient' },
      { label: 'MAGADHA', coords: [85.3, 24.7], style: 'ancient' },
      { label: 'VANGA / GAUDA', coords: [89.8, 23.7], style: 'ancient' },
      { label: 'KAMARUPA', coords: [93.2, 26.7], style: 'ancient' },
      { label: 'KALINGA', coords: [84.8, 20.1], style: 'ancient' },
      { label: 'DAKSHINAPATHA', coords: [77.4, 18.6], style: 'ancient' },
      { label: 'KARNATA', coords: [75.8, 14.2], style: 'ancient' },
      { label: 'TAMILAKAM', coords: [78.6, 10.6], style: 'ancient' },
      { label: 'SIMHALADVIPA', coords: [80.8, 7.6], style: 'ancient' },
    ];

    const list = showAncientGeography
      ? [...modernAndSeas, ...ancientJanapadas]
      : modernAndSeas.filter((m) => m.style === 'sea');

    return list
      .map((p) => {
        const pt = projection(p.coords);
        return pt ? { ...p, x: pt[0], y: pt[1] } : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [projection, showAncientGeography]);

  const mountainPasses = useMemo(() => {
    const passes: { name: string; coords: [number, number] }[] = [
      { name: 'Khyber Pass', coords: [71.15, 34.09] },
      { name: 'Bolan Pass', coords: [67.3, 29.88] },
    ];
    return passes
      .map((p) => {
        const pt = projection(p.coords);
        return pt ? { ...p, x: pt[0], y: pt[1] } : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [projection]);

  const viewBox = useMemo(() => {
    const w = SVG_WIDTH / zoomLevel;
    const h = SVG_HEIGHT / zoomLevel;
    const x = (SVG_WIDTH - w) / 2;
    const y = (SVG_HEIGHT - h) / 2;
    return `${x} ${y} ${w} ${h}`;
  }, [zoomLevel]);

  return (
    <section
      aria-label="Interactive Historical Map of Ancient and Undivided Bharat"
      className="bg-white border border-[#DDD7CB] rounded-sm overflow-hidden"
    >
      {/* Top Map Control Ribbon */}
      <div className="px-4 sm:px-5 py-3 border-b border-[#DDD7CB] bg-[#FAF8F4] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Visualization Mode Segmented Control */}
          <div
            role="group"
            aria-label="Map visualization mode"
            className="inline-flex items-center p-0.5 bg-[#EFECE4] rounded border border-[#DDD7CB]"
          >
            <button
              type="button"
              onClick={() => setVizMode('markers')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                vizMode === 'markers'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
              {t.modeMarkers}
            </button>
            <button
              type="button"
              onClick={() => setVizMode('heatmap')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-sm transition-colors whitespace-nowrap shrink-0 ${
                vizMode === 'heatmap'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
              {t.modeHeatmap}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowAncientGeography((v) => !v)}
            aria-pressed={showAncientGeography}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
              showAncientGeography
                ? 'bg-[#EFECE4] border-[#C7BFA9] text-[#1C1917]'
                : 'bg-white border-[#DDD7CB] text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            {showAncientGeography ? 'Ancient Bharat Layer: On' : 'Ancient Bharat Layer: Off'}
          </button>

          <button
            type="button"
            onClick={() => setShowEraBoundaries((v) => !v)}
            aria-pressed={showEraBoundaries}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 ${
              showEraBoundaries
                ? 'bg-[#EFECE4] border-[#C7BFA9] text-[#1C1917]'
                : 'bg-white border-[#DDD7CB] text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            {showEraBoundaries ? 'Era Boundaries: On' : 'Era Boundaries: Off'}
          </button>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1.5">
          <span
            data-testid="map-visible-count"
            className="text-xs font-mono tabular-nums text-[#57534E] mr-2"
          >
            {events.length} {events.length === 1 ? 'record' : 'records'} plotted
          </span>
          <button
            type="button"
            onClick={() => setZoomLevel((z) => Math.min(2.2, Number((z + 0.3).toFixed(2))))}
            aria-label="Zoom in map"
            className="p-1.5 border border-[#DDD7CB] bg-white hover:bg-[#EFECE4] rounded-sm text-[#1C1917] transition-colors"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoomLevel((z) => Math.max(1, Number((z - 0.3).toFixed(2))))}
            aria-label="Zoom out map"
            className="p-1.5 border border-[#DDD7CB] bg-white hover:bg-[#EFECE4] rounded-sm text-[#1C1917] transition-colors"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setZoomLevel(1)}
            aria-label="Reset map zoom"
            className="p-1.5 border border-[#DDD7CB] bg-white hover:bg-[#EFECE4] rounded-sm text-[#1C1917] transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Cartographic SVG Viewport */}
      <div className="relative bg-[#E2E7EE] w-full overflow-hidden">
        <svg
          data-testid="historical-map-svg"
          viewBox={viewBox}
          className="w-full h-[460px] sm:h-[550px] lg:h-[590px] block select-none"
          role="img"
          aria-label={`Accurate historical cartographic map of Ancient and Undivided Bharat showing ${events.length} documented records up to ${yearCeiling} CE`}
        >
          <defs>
            <radialGradient id="heatPlumeTargeted" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#9A3412" stopOpacity="0.48" />
              <stop offset="55%" stopColor="#B45309" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#B45309" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="heatPlumeBroad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#78350F" stopOpacity="0.42" />
              <stop offset="55%" stopColor="#A16207" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#A16207" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="oceanWash" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#E6EBF1" />
              <stop offset="100%" stopColor="#DCE3EC" />
            </linearGradient>
          </defs>

          {/* Archival Sea Backdrop */}
          <rect x="0" y="0" width={SVG_WIDTH} height={SVG_HEIGHT} fill="url(#oceanWash)" />

          {/* Cartographic Graticule */}
          <path
            d={graticulePath}
            fill="none"
            stroke="#C3CDD9"
            strokeWidth="0.6"
            strokeDasharray="2 3"
          />

          {/* Base Landmasses (High-Resolution Survey of India + Undivided Bharat Subcontinent) */}
          <g aria-label="Base landmasses">
            {baseCountries.map((feat) => {
              const d = pathGenerator(feat as unknown as GeoPermissibleObjects) ?? '';
              const isIndia = Boolean(feat.properties.official_soi);
              return (
                <path
                  key={feat.properties.id}
                  d={d}
                  fill={isIndia ? '#FAF7F0' : '#F1ECE2'}
                  stroke={isIndia ? '#57534E' : '#A8A29E'}
                  strokeWidth={isIndia ? 1.25 : 0.8}
                  strokeLinejoin="round"
                />
              );
            })}
          </g>

          {/* Historical Era Approximate Political Boundary Overlay */}
          {showEraBoundaries && (
            <g aria-label="Approximate historical era boundaries">
              {activeEraFeatures.map((feat, idx) => {
                const d = pathGenerator(feat as unknown as GeoPermissibleObjects) ?? '';
                return (
                  <path
                    key={`${feat.properties.layer_id}-${idx}`}
                    d={d}
                    fill={feat.properties.fill}
                    fillOpacity={feat.properties.opacity}
                    stroke={feat.properties.fill}
                    strokeOpacity={0.55}
                    strokeWidth={1.3}
                    strokeDasharray={
                      activeBoundaryInfo.layerId === 'era_1947_2025' ? undefined : '5 3'
                    }
                    strokeLinejoin="round"
                  />
                );
              })}
            </g>
          )}

          {/* Ancient Bharat Physiography: Mountain Arcs, Uttarapatha Route & Sarasvati Channel */}
          {showAncientGeography && (
            <g aria-label="Ancient Bharat physiography and corridors" pointerEvents="none">
              {/* Mountain Relief Ridges */}
              {mountainRanges.map((rng) => {
                const d = pathGenerator(rng as unknown as GeoPermissibleObjects) ?? '';
                return (
                  <g key={rng.properties.id}>
                    <path
                      d={d}
                      fill="none"
                      stroke="#B8AA95"
                      strokeWidth={5.5}
                      strokeLinecap="round"
                      opacity={0.32}
                    />
                    <path
                      d={d}
                      fill="none"
                      stroke="#8C7B65"
                      strokeWidth={1.2}
                      strokeDasharray="3 4"
                      opacity={0.65}
                    />
                  </g>
                );
              })}

              {/* Ancient Uttarapatha Corridor */}
              {ancientRoutes.map((route) => {
                const d = pathGenerator(route as unknown as GeoPermissibleObjects) ?? '';
                return (
                  <path
                    key={route.properties.id}
                    d={d}
                    fill="none"
                    stroke="#78350F"
                    strokeWidth={1.1}
                    strokeDasharray="2 4"
                    opacity={0.42}
                  />
                );
              })}

              {/* Sarasvati-Ghaggar Paleochannel */}
              {ancientRivers.map((ar) => {
                const d = pathGenerator(ar as unknown as GeoPermissibleObjects) ?? '';
                return (
                  <path
                    key={ar.properties.id}
                    d={d}
                    fill="none"
                    stroke="#7D9AB5"
                    strokeWidth={1.1}
                    strokeDasharray="3 3"
                    opacity={0.7}
                  />
                );
              })}

              {/* Historic Mountain Passes (Khyber & Bolan) */}
              {mountainPasses.map((pass) => (
                <g key={pass.name} transform={`translate(${pass.x}, ${pass.y})`}>
                  <polygon points="0,-4 4,3 -4,3" fill="#57534E" opacity={0.75} />
                  <text
                    x={-6}
                    y={3}
                    textAnchor="end"
                    className="fill-[#57534E] text-[7.5px] font-mono"
                  >
                    {pass.name}
                  </text>
                </g>
              ))}
            </g>
          )}

          {/* Major Sapta-Sindhu & Peninsular Rivers */}
          <g aria-label="Major rivers" pointerEvents="none">
            {baseRivers.map((river) => {
              const d = pathGenerator(river as unknown as GeoPermissibleObjects) ?? '';
              return (
                <path
                  key={river.properties.id}
                  d={d}
                  fill="none"
                  stroke="#8BA6C2"
                  strokeWidth={1.15}
                  strokeLinecap="round"
                  opacity={0.82}
                />
              );
            })}
          </g>

          {/* Geographic & Ancient Bharat Janapada Typography */}
          <g pointerEvents="none">
            {mapLabels.map((lbl) => (
              <text
                key={lbl.label}
                x={lbl.x}
                y={lbl.y}
                textAnchor="middle"
                className={
                  lbl.style === 'sea'
                    ? 'fill-[#64748B] text-[9.5px] font-serif italic tracking-[0.24em]'
                    : lbl.style === 'mountain'
                      ? 'fill-[#786A58] text-[7.5px] font-sans tracking-[0.22em] opacity-85'
                      : 'fill-[#6B6155] text-[8.5px] font-serif tracking-[0.14em] opacity-80'
                }
              >
                {lbl.label}
              </text>
            ))}
          </g>

          {/* Minimal Archival Compass Rose & Scale Bar (Top Right Margin) */}
          <g transform="translate(918, 62)" pointerEvents="none" opacity={0.7}>
            <circle r="20" fill="none" stroke="#64748B" strokeWidth="0.7" />
            <polygon points="0,-17 3.5,-3 0,-6 -3.5,-3" fill="#475569" />
            <polygon points="0,17 3,4 0,6 -3,4" fill="#94A3B8" />
            <line x1="-15" y1="0" x2="15" y2="0" stroke="#64748B" strokeWidth="0.6" />
            <text
              y="-23"
              textAnchor="middle"
              className="fill-[#475569] text-[8px] font-serif font-semibold"
            >
              N
            </text>
          </g>

          <g transform="translate(868, 668)" pointerEvents="none" opacity={0.75}>
            <line x1="0" y1="0" x2="86" y2="0" stroke="#475569" strokeWidth="1.2" />
            <line x1="0" y1="-3" x2="0" y2="3" stroke="#475569" strokeWidth="1.2" />
            <line x1="43" y1="-2" x2="43" y2="2" stroke="#475569" strokeWidth="1" />
            <line x1="86" y1="-3" x2="86" y2="3" stroke="#475569" strokeWidth="1.2" />
            <text x="0" y="-6" className="fill-[#475569] text-[8px] font-mono">
              0
            </text>
            <text x="86" y="-6" textAnchor="end" className="fill-[#475569] text-[8px] font-mono">
              500 km
            </text>
          </g>

          {/* Heatmap Mode Plumes */}
          {vizMode === 'heatmap' && (
            <g aria-label="Density heatmap overlay">
              {projectedEvents
                .filter((p) => !p.event.is_contextual)
                .map(({ event, x, y, r }) => {
                  const plumeR = r * 4.2;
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

          {/* Event Markers (Interactive SVG Buttons with distinct shapes + colors) */}
          <g aria-label="Documented historical event markers">
            {projectedEvents.map(({ event, x, y, r }) => {
              const isSelected = selectedEventId === event.id;
              const isHovered = hoveredEvent?.id === event.id;
              const isContextual = Boolean(event.is_contextual);
              const isTargeted = event.target_scope === 'Hindus specifically targeted';
              const displayRadius = vizMode === 'heatmap' ? Math.max(4.5, r * 0.55) : r;

              return (
                <g
                  key={event.id}
                  transform={`translate(${x}, ${y})`}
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
                  onMouseEnter={() => setHoveredEvent(event)}
                  onMouseLeave={() =>
                    setHoveredEvent((prev) => (prev?.id === event.id ? null : prev))
                  }
                  onFocus={() => setHoveredEvent(event)}
                  onBlur={() => setHoveredEvent((prev) => (prev?.id === event.id ? null : prev))}
                  className="cursor-pointer focus:outline-none"
                >
                  {(isSelected || isHovered) && (
                    <circle
                      r={displayRadius + 5}
                      fill="none"
                      stroke={isContextual ? '#1E3A8A' : '#7C2D12'}
                      strokeWidth={1.6}
                      strokeOpacity={0.85}
                    />
                  )}

                  {isContextual ? (
                    <polygon
                      points={`0,${-displayRadius} ${displayRadius},0 0,${displayRadius} ${-displayRadius},0`}
                      fill="#1E3A8A"
                      fillOpacity={0.9}
                      stroke="#FFFFFF"
                      strokeWidth={1.3}
                    />
                  ) : isTargeted ? (
                    <circle
                      r={displayRadius}
                      fill="#9A3412"
                      fillOpacity={0.82}
                      stroke="#FFFFFF"
                      strokeWidth={1.3}
                    />
                  ) : (
                    <>
                      <circle
                        r={displayRadius}
                        fill="#78350F"
                        fillOpacity={0.28}
                        stroke="#78350F"
                        strokeWidth={2}
                      />
                      <circle r={Math.max(2.5, displayRadius * 0.35)} fill="#78350F" />
                    </>
                  )}
                </g>
              );
            })}
          </g>
        </svg>

        {/* Floating Archival Hover Readout */}
        {hoveredEvent && (
          <div
            role="status"
            className="pointer-events-none absolute top-4 left-4 max-w-xs sm:max-w-sm bg-white/95 backdrop-blur-xs border border-[#DDD7CB] p-3.5 shadow-sm rounded-sm"
          >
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
                <span className="text-[#78716C]">Scope: </span>
                <span className="font-medium text-[#1C1917]">{hoveredEvent.target_scope}</span>
              </div>
              <div>
                <span className="text-[#78716C]">Scale: </span>
                <span className="font-mono tabular-nums text-[#1C1917]">
                  {formatCasualtyRange(
                    hoveredEvent.casualty_range.low,
                    hoveredEvent.casualty_range.high
                  )}
                </span>
              </div>
              <div>
                <span className="text-[#78716C]">Confidence: </span>
                <span>{CONFIDENCE_LABELS[hoveredEvent.confidence][lang]}</span>
              </div>
            </div>
          </div>
        )}

        {/* Compact Legend Overlay (Bottom Left) */}
        <div className="absolute bottom-3 left-3 bg-white/92 backdrop-blur-xs border border-[#DDD7CB] px-3.5 py-2.5 text-[11px] text-[#44403C] rounded-sm hidden sm:block">
          <div className="font-medium text-[#1C1917] mb-1.5">
            Cartographic Key (Sized by Documented Scale)
          </div>
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span
                className="inline-block w-3 h-3 rounded-full bg-[#9A3412] shrink-0"
                aria-hidden="true"
              />
              <span>Hindus specifically targeted</span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className="inline-block w-3 h-3 rounded-full border-2 border-[#78350F] bg-[#78350F]/25 shrink-0"
                aria-hidden="true"
              />
              <span>Indians broadly (Hindus among victims)</span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className="inline-block w-2.5 h-2.5 rotate-45 bg-[#1E3A8A] shrink-0 ml-0.5"
                aria-hidden="true"
              />
              <span>Contextual balance record (protection / Hindu ruler)</span>
            </div>
            {showAncientGeography && (
              <div className="flex items-center gap-2 pt-1 mt-0.5 border-t border-[#EFECE4] text-[#57534E]">
                <span
                  className="inline-block w-3 border-t border-dashed border-[#78350F] shrink-0"
                  aria-hidden="true"
                />
                <span>Uttarapatha corridor, Sarasvati channel &amp; passes</span>
              </div>
            )}
          </div>
        </div>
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
              <span>Filter map to slider year</span>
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
          <span>{t.boundaryNotice}</span>
          <span className="font-mono shrink-0">{activeBoundaryInfo.sourceLabel}</span>
        </div>
      </div>
    </section>
  );
}
