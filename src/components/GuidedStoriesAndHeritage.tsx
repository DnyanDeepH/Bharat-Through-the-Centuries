import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Landmark, Map as MapIcon, Search } from 'lucide-react';
import heritageAndStoriesRaw from '../data/heritageAndStories.json';
import type { HistoricalEvent, Language } from '../types/archive';
import { getPlateByKey, type MiniaturePlateKey } from '../lib/visualPlates';
import {
  filterTempleHeritageSites,
  getAllTempleHeritageSites,
  getHeritageTraditionCounts,
  resolveLinkedEventsForSite,
  type TempleHeritageSite,
} from '../lib/templeHeritage';
import {
  MiniatureFolioPlate,
  TempleElevationSvg,
} from './ArchivalIllustrations';
import { TempleHeritageCard } from './TempleHeritageCard';

interface GuidedChapter {
  id: string;
  chapter_number: string;
  span_label: string;
  title: string;
  title_hi: string;
  plate_key: MiniaturePlateKey;
  focus_era_id: string;
  focus_year_ceiling: number;
  pull_quote: string;
  quote_source: string;
  narrative_paragraphs: string[];
  key_takeaways: string[];
  linked_event_ids: string[];
}

const guidedChapters = heritageAndStoriesRaw.guided_chapters as GuidedChapter[];
const heritageSites = getAllTempleHeritageSites();

interface GuidedStoryChaptersViewProps {
  events: HistoricalEvent[];
  lang: Language;
  onSelectEvent: (event: HistoricalEvent) => void;
  onExploreEraOnMap: (eraId: string) => void;
}

export function GuidedStoryChaptersView({
  events,
  lang,
  onSelectEvent,
  onExploreEraOnMap,
}: GuidedStoryChaptersViewProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const chapter = guidedChapters[activeIndex] ?? guidedChapters[0];
  const plate = getPlateByKey(chapter.plate_key);

  const linkedEvents = useMemo(
    () =>
      chapter.linked_event_ids
        .map((id) => events.find((e) => e.id === id))
        .filter((e): e is HistoricalEvent => Boolean(e)),
    [chapter.linked_event_ids, events]
  );

  const progressPct = Math.round(((activeIndex + 1) / guidedChapters.length) * 100);

  return (
    <section
      data-testid="guided-stories-view"
      aria-label="Illustrated Interactive Guided Story Chapters"
      className="space-y-6"
    >
      {/* Chapter Progress Rail & 6-Chapter Selector */}
      <div className="bg-white border border-[#DDD7CB] rounded-sm p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-mono uppercase tracking-[0.16em] text-[#78716C] flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#7C2D12]" aria-hidden="true" />
            <span>
              Curated Chronological Exhibition · Chapter {chapter.chapter_number} of 0
              {guidedChapters.length}
            </span>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#57534E]">
            {chapter.span_label} · {progressPct}% through exhibition
          </span>
        </div>

        {/* Thin Editorial Progress Hairline */}
        <div className="h-1 w-full bg-[#EFECE4] rounded-xs overflow-hidden">
          <div
            className="h-full bg-[#7C2D12] transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div
          role="tablist"
          aria-label="Guided exhibition chapters"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2"
        >
          {guidedChapters.map((ch, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={ch.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`story-chapter-tab-${ch.chapter_number}`}
                onClick={() => setActiveIndex(idx)}
                className={`text-left px-3 py-2 rounded-xs border transition-colors ${
                  active
                    ? 'bg-[#7C2D12] text-[#FAF7F0] border-[#7C2D12]'
                    : 'bg-[#FAF8F4] text-[#292524] border-[#E6E1D6] hover:border-[#B9AE9A]'
                }`}
              >
                <div
                  className={`text-[10px] font-mono tabular-nums ${
                    active ? 'text-[#FDE8D8]' : 'text-[#78716C]'
                  }`}
                >
                  {ch.chapter_number} · {ch.span_label}
                </div>
                <div className="text-xs font-medium mt-0.5 line-clamp-1">
                  {lang === 'hi' ? ch.title_hi : ch.title}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Asymmetric Museum Reading Canvas (7 cols Essay / 5 cols Sticky Miniature Folio & Citations) */}
      <article className="bg-white border border-[#DDD7CB] rounded-sm p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          <header className="border-b border-[#EFECE4] pb-4 space-y-1.5">
            <div className="text-xs font-mono uppercase tracking-[0.18em] text-[#78716C]">
              Chapter {chapter.chapter_number} · {chapter.span_label}
            </div>
            <h3 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917] leading-tight [text-wrap:balance]">
              {lang === 'hi' ? chapter.title_hi : chapter.title}
            </h3>
          </header>

          {/* Editorial Narrative Prose with Initial Drop Cap on Opening Paragraph */}
          <div className="space-y-4 max-w-[68ch] text-[15px] text-[#292524] leading-[1.78]">
            {chapter.narrative_paragraphs.map((para, pIdx) => (
              <p
                key={pIdx}
                className={
                  pIdx === 0
                    ? 'first-letter:text-5xl first-letter:font-serif first-letter:font-semibold first-letter:text-[#7C2D12] first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-none'
                    : ''
                }
              >
                {para}
              </p>
            ))}
          </div>

          {/* Museum-Editorial Pull Quote (Top & Bottom Hairline Rules — zero border-l-4) */}
          <blockquote className="py-5 my-4 border-y border-[#DDD7CB] space-y-2">
            <p className="font-serif italic text-xl sm:text-2xl text-[#1C1917] leading-snug">
              “{chapter.pull_quote}”
            </p>
            <footer className="text-xs font-mono text-[#78716C]">
              — {chapter.quote_source}
            </footer>
          </blockquote>

          {/* Key Scholarly Takeaways */}
          <div className="space-y-2">
            <h4 className="text-xs font-mono uppercase tracking-[0.16em] text-[#78716C]">
              Curatorial &amp; Historiographical Notes
            </h4>
            <ul className="space-y-2 text-sm text-[#44403C]">
              {chapter.key_takeaways.map((item) => (
                <li key={item} className="leading-relaxed">
                  – {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Chapter Navigation Bar */}
          <div className="pt-5 border-t border-[#EFECE4] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveIndex((prev) => Math.max(0, prev - 1))}
                disabled={activeIndex === 0}
                className="px-3.5 py-2 text-xs font-medium bg-[#FAF8F4] border border-[#DDD7CB] rounded-xs text-[#292524] hover:bg-[#EFECE4] disabled:opacity-40 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Previous Chapter
              </button>
              <button
                type="button"
                onClick={() =>
                  setActiveIndex((prev) => Math.min(guidedChapters.length - 1, prev + 1))
                }
                disabled={activeIndex === guidedChapters.length - 1}
                className="px-3.5 py-2 text-xs font-medium bg-[#7C2D12] text-[#FAF7F0] hover:bg-[#9A3412] rounded-xs disabled:opacity-40 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                Next Chapter
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onExploreEraOnMap(chapter.focus_era_id)}
              className="text-xs font-medium text-[#1E3A8A] hover:underline inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
              Explore This Era on Atlas
            </button>
          </div>
        </div>

        {/* Right Sticky Margin Column: Illuminated Miniature Plate + Linked Dossiers */}
        <aside className="lg:col-span-5 space-y-5 lg:sticky lg:top-20">
          <MiniatureFolioPlate plate={plate} lang={lang} aspectClass="aspect-[4/3]" />

          <div className="bg-[#FAF8F4] border border-[#E6E1D6] rounded-sm p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-mono uppercase tracking-[0.15em] text-[#78716C]">
                Sourced Dossiers in This Chapter
              </h4>
              <span className="text-[11px] font-mono tabular-nums text-[#57534E]">
                {linkedEvents.length}
              </span>
            </div>

            <ul className="divide-y divide-[#E6E1D6]">
              {linkedEvents.map((ev) => (
                <li key={ev.id} className="py-2 first:pt-0 last:pb-0">
                  <button
                    type="button"
                    onClick={() => onSelectEvent(ev)}
                    className="w-full text-left group"
                  >
                    <div className="text-[10px] font-mono tabular-nums text-[#78716C]">
                      {ev.date_display} · {ev.place}
                    </div>
                    <div className="font-serif text-sm font-semibold text-[#1C1917] group-hover:text-[#7C2D12] leading-snug mt-0.5">
                      {lang === 'hi' ? ev.title_hi : ev.title}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </article>
    </section>
  );
}

interface TempleHeritageGalleryViewProps {
  events: HistoricalEvent[];
  lang: Language;
  initialSiteId?: string | null;
  onSelectEvent: (event: HistoricalEvent) => void;
}

export function TempleHeritageGalleryView({
  events,
  lang,
  initialSiteId,
  onSelectEvent,
}: TempleHeritageGalleryViewProps) {
  const [selectedTradition, setSelectedTradition] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedSiteId, setSelectedSiteId] = useState<string>(
    initialSiteId && heritageSites.some((s) => s.id === initialSiteId)
      ? initialSiteId
      : heritageSites[0].id
  );
  const [spotlightImgFailed, setSpotlightImgFailed] = useState(false);
  const monographRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialSiteId && heritageSites.some((s) => s.id === initialSiteId)) {
      setSelectedSiteId(initialSiteId);
      setSelectedTradition('all');
      setSearchQuery('');
    }
  }, [initialSiteId]);

  const traditionCounts = useMemo(() => getHeritageTraditionCounts(heritageSites), []);

  const filteredSites = useMemo(
    () => filterTempleHeritageSites(heritageSites, selectedTradition, searchQuery),
    [selectedTradition, searchQuery]
  );

  const activeSite: TempleHeritageSite = useMemo(() => {
    return (
      filteredSites.find((s) => s.id === selectedSiteId) ??
      filteredSites[0] ??
      heritageSites[0]
    );
  }, [filteredSites, selectedSiteId]);

  useEffect(() => {
    setSpotlightImgFailed(false);
  }, [activeSite.id]);

  const activeLinkedEvents = useMemo(
    () => resolveLinkedEventsForSite(activeSite, events),
    [activeSite, events]
  );

  const handleInspectMonograph = (site: TempleHeritageSite) => {
    setSelectedSiteId(site.id);
    monographRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      data-testid="temple-heritage-gallery"
      aria-label="Visual Temple Heritage and Architecture Gallery"
      className="space-y-6"
    >
      {/* Header + Architectural Tradition Filter Control */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 border-b border-[#DDD7CB] pb-4">
        <div className="min-w-0">
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#78716C]">
            Sacred Architecture &amp; Monumental Traditions · Undivided Bharat
          </p>
          <h2 className="font-serif text-3xl font-semibold text-[#1C1917] mt-1 flex items-center gap-2">
            <Landmark className="w-6 h-6 text-[#7C2D12] shrink-0" aria-hidden="true" />
            {lang === 'hi'
              ? 'मंदिर स्थापत्य एवं विरासत गैलरी'
              : 'Temple Heritage & Architecture Gallery'}
          </h2>
          <p className="text-sm text-[#57534E] mt-1 max-w-xl leading-relaxed">
            High-resolution archival plates, architectural elevation studies, and scholarly cultural
            monographs examining landmark sanctuaries and monastic universities referenced across
            the archive.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter by architectural tradition"
          className="flex flex-wrap xl:flex-nowrap items-center gap-1 p-1 bg-[#EFECE4] border border-[#DDD7CB] rounded-sm shrink-0"
        >
          <button
            type="button"
            onClick={() => setSelectedTradition('all')}
            className={`px-2 py-1 text-[11px] font-medium rounded-xs transition-colors whitespace-nowrap ${
              selectedTradition === 'all'
                ? 'bg-white text-[#1C1917] shadow-xs'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            All ({heritageSites.length})
          </button>
          {traditionCounts.map(({ tradition, count }) => (
            <button
              key={tradition}
              type="button"
              onClick={() => setSelectedTradition(tradition)}
              className={`px-2 py-1 text-[11px] font-medium rounded-xs transition-colors whitespace-nowrap ${
                selectedTradition === tradition
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              {tradition} ({count})
            </button>
          ))}
        </div>
      </div>

      {/* Featured Architectural Monograph Spotlight */}
      <div
        ref={monographRef}
        data-testid="heritage-monograph-spotlight"
        className="bg-white border border-[#DDD7CB] rounded-sm p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start scroll-mt-20"
      >
        <div className="lg:col-span-5 space-y-2.5">
          <figure className="space-y-2">
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-sm border border-[#DDD7CB] bg-[#EFECE4]">
              {!spotlightImgFailed ? (
                <img
                  src={activeSite.image_src}
                  alt={activeSite.image_alt}
                  referrerPolicy="no-referrer"
                  onError={() => setSpotlightImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-gradient-to-br from-[#F2ECE1] to-[#DED5C3]">
                  <TempleElevationSvg type={activeSite.svg_elevation} className="w-40 h-28" />
                  <span className="mt-2 font-serif text-sm text-[#292524]">
                    {lang === 'hi' ? activeSite.site_name_hi : activeSite.site_name}
                  </span>
                </div>
              )}
            </div>
            <figcaption className="text-[11px] font-serif italic text-[#57534E] leading-snug">
              <span className="not-italic font-mono text-[10px] uppercase tracking-wider text-[#78716C] mr-1.5">
                {activeSite.plate_code} —
              </span>
              {activeSite.image_alt}.
            </figcaption>
          </figure>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="border-b border-[#EFECE4] pb-3">
            <div className="text-xs font-mono text-[#78716C]">
              {activeSite.tradition_category} · {activeSite.region} · {activeSite.plate_code}
            </div>
            <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-0.5">
              {lang === 'hi' ? activeSite.site_name_hi : activeSite.site_name}
            </h3>
            <p className="text-xs text-[#57534E] mt-1 leading-relaxed">
              <strong className="text-[#292524]">Style:</strong> {activeSite.architectural_style} ·{' '}
              <strong className="text-[#292524]">Patronage:</strong> {activeSite.dynasty_patronage}{' '}
              · <strong className="text-[#292524]">Period:</strong> {activeSite.period_built}
            </p>
          </div>

          {/* Bespoke Inline Archival Architectural Elevation Study */}
          <div className="bg-[#FAF8F4] border border-[#E6E1D6] rounded-xs p-3.5">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[#78716C] mb-1">
              <span>Archival Architectural Elevation Study</span>
              <span>{activeSite.architectural_style}</span>
            </div>
            <TempleElevationSvg type={activeSite.svg_elevation} className="w-full h-28" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[13px] text-[#44403C] leading-relaxed">
            <div>
              <h4 className="text-[11px] font-mono uppercase tracking-wider text-[#78716C] mb-1">
                Cultural &amp; Civic Context
              </h4>
              <p>{activeSite.cultural_context}</p>
            </div>
            <div>
              <h4 className="text-[11px] font-mono uppercase tracking-wider text-[#78716C] mb-1">
                Architectural Character
              </h4>
              <p>{activeSite.architectural_notes}</p>
            </div>
            <div>
              <h4 className="text-[11px] font-mono uppercase tracking-wider text-[#78716C] mb-1">
                Documented Historical Arc
              </h4>
              <p>{activeSite.historical_trajectory}</p>
            </div>
          </div>

          <div className="pt-3 border-t border-[#EFECE4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs font-serif italic text-[#57534E]">
              Reference: {activeSite.scholarly_citation}
            </p>
            {activeLinkedEvents.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {activeLinkedEvents.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => onSelectEvent(ev)}
                    className="px-2.5 py-1 text-xs font-medium text-[#7C2D12] bg-[#FAF8F4] hover:bg-[#EFECE4] border border-[#DDD7CB] rounded-xs whitespace-nowrap transition-colors"
                  >
                    Open Dossier ({ev.date_start} CE)
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Filter & Search Toolbar Above Visual Card Grid */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div className="text-xs font-mono text-[#57534E] tabular-nums">
          Showing <strong className="text-[#1C1917]">{filteredSites.length}</strong> of{' '}
          <strong className="text-[#1C1917]">{heritageSites.length}</strong> documented architectural
          sites
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="w-3.5 h-3.5 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search architectural sites by name, region, dynasty, or style"
            placeholder="Search site, dynasty, or style..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-[#DDD7CB] rounded-sm text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#7C2D12]"
          />
        </div>
      </div>

      {/* High-Resolution Temple Heritage & Architecture Visual Card Grid */}
      {filteredSites.length === 0 ? (
        <div className="bg-white border border-[#DDD7CB] rounded-sm p-8 text-center space-y-2">
          <p className="font-serif text-lg text-[#1C1917]">
            No architectural sites match this filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedTradition('all');
              setSearchQuery('');
            }}
            className="text-xs font-medium text-[#7C2D12] hover:underline"
          >
            Reset heritage gallery filters
          </button>
        </div>
      ) : (
        <div
          data-testid="temple-heritage-card-grid"
          className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5"
        >
          {filteredSites.map((site) => (
            <TempleHeritageCard
              key={site.id}
              site={site}
              events={events}
              lang={lang}
              variant="gallery"
              isSelected={site.id === activeSite.id}
              onInspectMonograph={handleInspectMonograph}
              onSelectEvent={onSelectEvent}
            />
          ))}
        </div>
      )}
    </section>
  );
}
