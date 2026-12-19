import { useState } from 'react';
import { ArrowRight, BookOpen, ChevronDown, ChevronUp, Compass, Landmark } from 'lucide-react';
import type { HistoricalEvent, Language } from '../types/archive';
import {
  getAllTempleHeritageSites,
  getFeaturedShowcaseHeritageSites,
  resolveLinkedEventsForSite,
  type TempleHeritageSite,
} from '../lib/templeHeritage';
import { TempleElevationSvg } from './ArchivalIllustrations';

interface TempleHeritageCardProps {
  site: TempleHeritageSite;
  events: HistoricalEvent[];
  lang: Language;
  variant?: 'gallery' | 'compact';
  isSelected?: boolean;
  onInspectMonograph?: (site: TempleHeritageSite) => void;
  onSelectEvent?: (event: HistoricalEvent) => void;
}

/**
 * Reusable 'Temple Heritage & Architecture' visual card displaying representative
 * high-resolution archival imagery, architectural elevation diagrams, and concise
 * scholarly descriptions highlighting historical and cultural context.
 */
export function TempleHeritageCard({
  site,
  events,
  lang,
  variant = 'gallery',
  isSelected = false,
  onInspectMonograph,
  onSelectEvent,
}: TempleHeritageCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [showElevation, setShowElevation] = useState(false);

  const linkedEvents = resolveLinkedEventsForSite(site, events);
  const displayName = lang === 'hi' ? site.site_name_hi : site.site_name;

  if (variant === 'compact') {
    return (
      <article
        data-testid={`temple-heritage-card-compact-${site.id}`}
        className="bg-[#FAF8F4] border border-[#DDD7CB] rounded-sm overflow-hidden grid grid-cols-1 sm:grid-cols-12"
      >
        <div className="sm:col-span-5 relative bg-[#EFEAE0] overflow-hidden min-h-[168px]">
          {!imgFailed ? (
            <img
              src={site.image_src}
              alt={site.image_alt}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 bg-gradient-to-br from-[#F2ECE1] to-[#DED5C3] text-center">
              <TempleElevationSvg type={site.svg_elevation} className="w-28 h-20" />
              <span className="mt-1 font-serif text-xs text-[#44403C]">{displayName}</span>
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1C1917]/80 via-[#1C1917]/35 to-transparent px-3 py-2">
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#FAF7F0]">
              {site.plate_code} · {site.tradition_category}
            </span>
          </div>
        </div>

        <div className="sm:col-span-7 p-4 flex flex-col justify-between gap-2.5">
          <div>
            <div className="text-[11px] font-mono text-[#78716C]">
              {site.region} · {site.architectural_style}
            </div>
            <h4 className="font-serif text-lg font-semibold text-[#1C1917] mt-0.5 leading-snug">
              {displayName}
            </h4>
            <p className="text-xs text-[#44403C] mt-1.5 leading-relaxed">
              {site.cultural_context}
            </p>
            <p className="text-xs text-[#57534E] mt-1.5 leading-relaxed">
              <strong className="text-[#292524] font-medium">Architecture:</strong>{' '}
              {site.architectural_notes}
            </p>
          </div>
          <div className="pt-2 border-t border-[#E6E1D6] flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="font-serif italic text-[#57534E] truncate max-w-full">
              {site.scholarly_citation}
            </span>
            {onInspectMonograph && (
              <button
                type="button"
                onClick={() => onInspectMonograph(site)}
                className="inline-flex items-center gap-1 font-medium text-[#7C2D12] hover:underline whitespace-nowrap shrink-0"
              >
                Full Monograph
                <ArrowRight className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      data-testid={`temple-heritage-card-${site.id}`}
      className={`group bg-white border rounded-sm overflow-hidden flex flex-col justify-between transition-colors ${
        isSelected
          ? 'border-[#7C2D12] bg-[#FCF9F3]'
          : 'border-[#DDD7CB] hover:border-[#B8AD99]'
      }`}
    >
      <div>
        {/* High-Resolution Representative Architectural Folio Plate */}
        <figure className="relative aspect-[4/3] w-full overflow-hidden bg-[#ECE6DA] border-b border-[#E5DFD3]">
          {!imgFailed ? (
            <img
              src={site.image_src}
              alt={site.image_alt}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-5 bg-gradient-to-br from-[#F2ECE1] via-[#E5DCCB] to-[#D4C7AF] text-center">
              <TempleElevationSvg type={site.svg_elevation} className="w-36 h-24" />
              <span className="mt-2 font-serif text-sm font-medium text-[#292524]">
                {displayName}
              </span>
            </div>
          )}

          {/* Subtle Bottom Contrast Scrim for Archival Figure Reference */}
          <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1C1917]/82 via-[#1C1917]/38 to-transparent px-3.5 py-2.5 flex items-center justify-between gap-2 text-[11px] font-mono text-[#FAF7F0]">
            <span className="tracking-wider uppercase">{site.plate_code}</span>
            <span className="truncate text-[#E6DCCB]">{site.tradition_category}</span>
          </figcaption>
        </figure>

        {/* Card Editorial Body */}
        <div className="p-4 sm:p-5 space-y-3">
          {/* Quiet Unboxed Metadata (Zero Static Pills) */}
          <div className="text-[11px] font-mono text-[#78716C] flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>{site.region}</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#57534E]">{site.architectural_style}</span>
          </div>

          <div>
            <h3 className="font-serif text-xl font-semibold text-[#1C1917] leading-snug">
              {displayName}
            </h3>
            <p className="text-xs text-[#78716C] mt-0.5">
              {site.dynasty_patronage}
            </p>
          </div>

          {/* Scholarly Cultural & Historical Context */}
          <div className="space-y-2 text-[13px] text-[#44403C] leading-relaxed">
            <p>{site.cultural_context}</p>
            <p className="text-xs text-[#57534E] leading-relaxed">
              <span className="font-medium text-[#292524]">Historical arc:</span>{' '}
              {site.historical_trajectory}
            </p>
          </div>

          {/* Collapsible Archival Elevation Diagram */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowElevation((v) => !v)}
              aria-expanded={showElevation}
              className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#57534E] hover:text-[#1C1917] transition-colors"
            >
              <Compass className="w-3.5 h-3.5 text-[#7C2D12]" aria-hidden="true" />
              {showElevation ? 'Hide Elevation Study' : 'View Architectural Elevation'}
              {showElevation ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>

            {showElevation && (
              <div className="mt-2.5 bg-[#FAF8F4] border border-[#E6E1D6] rounded-xs p-3 space-y-1.5">
                <TempleElevationSvg type={site.svg_elevation} className="w-full h-24" />
                <p className="text-[11px] text-[#57534E] leading-snug">
                  {site.architectural_notes}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Scholarly Citation & Interactive Dossier / Monograph Footer */}
      <div className="px-4 sm:px-5 py-3.5 border-t border-[#EFECE4] bg-[#FAF8F4] space-y-2.5">
        <p className="text-[11px] font-serif italic text-[#57534E] leading-snug">
          Source: {site.scholarly_citation}
        </p>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          {onInspectMonograph ? (
            <button
              type="button"
              onClick={() => onInspectMonograph(site)}
              className={`inline-flex items-center gap-1 text-xs font-medium transition-colors whitespace-nowrap ${
                isSelected
                  ? 'text-[#1C1917]'
                  : 'text-[#7C2D12] hover:underline'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {isSelected ? 'Viewing Full Monograph' : 'Inspect Monograph'}
            </button>
          ) : (
            <span className="text-[11px] font-mono text-[#78716C] tabular-nums">
              {site.period_built.split('(')[0].trim()}
            </span>
          )}

          {onSelectEvent && linkedEvents.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {linkedEvents.slice(0, 2).map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => onSelectEvent(ev)}
                  className="px-2 py-1 text-[11px] font-medium text-[#1E3A8A] bg-white hover:bg-[#EFECE4] border border-[#DDD7CB] rounded-xs transition-colors whitespace-nowrap tabular-nums"
                >
                  Dossier ({ev.date_start} CE)
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}

interface TempleHeritageShowcaseSectionProps {
  events: HistoricalEvent[];
  lang: Language;
  onSelectEvent: (event: HistoricalEvent) => void;
  onOpenFullGallery: (siteId?: string) => void;
}

/**
 * Curated 4-card visual showcase strip surfaced directly on the Atlas view,
 * inviting visitors into the full 8-site Temple Heritage & Architecture Gallery.
 */
export function TempleHeritageShowcaseSection({
  events,
  lang,
  onSelectEvent,
  onOpenFullGallery,
}: TempleHeritageShowcaseSectionProps) {
  const allSites = getAllTempleHeritageSites();
  const featuredSites = getFeaturedShowcaseHeritageSites();

  return (
    <section
      data-testid="atlas-temple-heritage-showcase"
      aria-label="Temple Heritage and Architecture Visual Cards"
      className="space-y-5 pt-2"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#DDD7CB] pb-3.5">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#78716C]">
            Architectural &amp; Cultural Context · Undivided Bharat
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1 flex items-center gap-2">
            <Landmark className="w-5 h-5 text-[#7C2D12] shrink-0" aria-hidden="true" />
            {lang === 'hi'
              ? 'मंदिर स्थापत्य एवं सांस्कृतिक विरासत'
              : 'Temple Heritage & Architecture'}
          </h2>
          <p className="text-sm text-[#57534E] mt-1 max-w-2xl leading-relaxed">
            Representative archival plates and scholarly notes profiling significant sanctuaries and
            monastic universities documented in the database—spanning Nagara, Kashmiri ashlar, Pala
            monastic, Kalinga, Dravida, and Konkan traditions.
          </p>
        </div>

        <button
          type="button"
          data-testid="showcase-open-full-heritage"
          onClick={() => onOpenFullGallery()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#7C2D12] bg-white hover:bg-[#FAF8F4] border border-[#DDD7CB] rounded-sm transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          Explore All {allSites.length} Architectural Sites
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {featuredSites.map((site) => (
          <TempleHeritageCard
            key={site.id}
            site={site}
            events={events}
            lang={lang}
            variant="gallery"
            onInspectMonograph={(s) => onOpenFullGallery(s.id)}
            onSelectEvent={onSelectEvent}
          />
        ))}
      </div>
    </section>
  );
}
