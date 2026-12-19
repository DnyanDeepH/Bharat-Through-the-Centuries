import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import eventsRaw from './data/events.json';
import erasRaw from './data/eras.json';
import sourcesRaw from './data/sources.json';
import gapAuditRaw from './data/gapAudit.json';
import type {
  FilterState,
  GapAuditItem,
  HistoricalEra,
  HistoricalEvent,
  Language,
  SourceEntry,
} from './types/archive';
import {
  DEFAULT_FILTERS,
  filterEvents,
  getPublicEvents,
  parseEventIdFromSearch,
} from './lib/filters';
import {
  buildCoverageMatrix,
  computeMatrixSummary,
  evaluateGapAudit,
} from './lib/completeness';
import { evaluatePublishGate } from './lib/schema';
import { formatCasualtyRange, getRegionLabel } from './lib/constants';
import { UI_STRINGS } from './lib/i18n';
import {
  clearLocalArchiveState,
  countLocalChanges,
  loadLocalArchiveState,
  mergeArchiveEvents,
  saveLocalArchiveState,
  type LocalArchiveState,
} from './lib/localArchive';
import { TopNav, type ActiveSection } from './components/TopNav';
import { MapFilterBar } from './components/MapFilterBar';
import { HistoricalMap } from './components/HistoricalMap';
import { EventDetailModal } from './components/EventDetailModal';
import { EventDatabaseView } from './components/EventDatabaseView';
import { ErasAndDebatesView, type StoriesSubTab } from './components/ErasAndDebatesView';
import { CompletenessCMSView } from './components/CompletenessCMSView';
import { ArchiveAndMethodologyView } from './components/ArchiveAndMethodologyView';
import { SubmitEventModal } from './components/SubmitEventModal';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { CenturiesView } from './components/CenturiesView';
import { ExhibitionBanner } from './components/ExhibitionBanner';
import { RegionalImpactGrid } from './components/RegionalImpactGrid';
import { TempleHeritageShowcaseSection } from './components/TempleHeritageCard';

const eras = erasRaw as HistoricalEra[];
const sources = sourcesRaw as SourceEntry[];
const auditItems = gapAuditRaw.audit_items as GapAuditItem[];

export default function App() {
  const [localState, setLocalState] = useState<LocalArchiveState>(() => loadLocalArchiveState());
  const [events, setEvents] = useState<HistoricalEvent[]>(() =>
    mergeArchiveEvents(eventsRaw as HistoricalEvent[], loadLocalArchiveState())
  );
  const [activeSection, setActiveSection] = useState<ActiveSection>('atlas');
  const [lang, setLang] = useState<Language>('en');
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return parseEventIdFromSearch(window.location.search);
  });
  const [highlightedEventId, setHighlightedEventId] = useState<string | null>(null);
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [isPlayingSpread, setIsPlayingSpread] = useState(false);
  const [storiesSubTab, setStoriesSubTab] = useState<StoriesSubTab>('stories');
  const [selectedHeritageSiteId, setSelectedHeritageSiteId] = useState<string | null>(null);
  const [showMapRoutes, setShowMapRoutes] = useState(true);
  const mapSectionRef = useRef<HTMLDivElement | null>(null);
  const localChangesCount = useMemo(() => countLocalChanges(localState), [localState]);

  const handleOpenHeritageGallery = (siteId?: string) => {
    setSelectedHeritageSiteId(siteId ?? null);
    setStoriesSubTab('heritage');
    setActiveSection('debates');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const t = UI_STRINGS[lang];

  const publicEvents = useMemo(() => getPublicEvents(events), [events]);
  const filteredEvents = useMemo(() => filterEvents(events, filters), [events, filters]);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) ?? null,
    [events, selectedEventId]
  );

  const matrixSummary = useMemo(() => {
    const cells = buildCoverageMatrix(events, eras);
    return computeMatrixSummary(cells, events, eras);
  }, [events]);

  const gapVerifiedCount = useMemo(
    () => evaluateGapAudit(events, auditItems).filter((g) => g.verified).length,
    [events]
  );

  // Sync shareable ?event=<id> URL parameter without page reload
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (selectedEventId) {
      url.searchParams.set('event', selectedEventId);
    } else {
      url.searchParams.delete('event');
    }
    window.history.replaceState({}, '', url.toString());
  }, [selectedEventId]);

  // Animated Chronological Spread playback loop
  useEffect(() => {
    if (!isPlayingSpread) return;
    const timer = window.setInterval(() => {
      setFilters((prev) => {
        const nextYear = prev.yearCeiling >= 2025 ? 700 : Math.min(2025, prev.yearCeiling + 25);
        if (nextYear >= 2025) {
          setIsPlayingSpread(false);
        }
        return {
          ...prev,
          filterByYear: true,
          yearCeiling: nextYear,
        };
      });
    }, 350);
    return () => window.clearInterval(timer);
  }, [isPlayingSpread]);

  const handleUpdateFilters = (patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleResetFilters = () => {
    setIsPlayingSpread(false);
    setFilters(DEFAULT_FILTERS);
  };

  const handleTogglePlaySpread = () => {
    if (isPlayingSpread) {
      setIsPlayingSpread(false);
      return;
    }
    setFilters((prev) => ({
      ...prev,
      filterByYear: true,
      yearCeiling: prev.yearCeiling >= 2025 ? 700 : prev.yearCeiling,
    }));
    setIsPlayingSpread(true);
  };

  const handleExploreEraOnMap = (eraId: string) => {
    const eraObj = eras.find((e) => e.id === eraId);
    setIsPlayingSpread(false);
    setFilters({
      ...DEFAULT_FILTERS,
      era: eraId,
      yearCeiling: eraObj ? eraObj.end_year : 2025,
      filterByYear: false,
    });
    setActiveSection('atlas');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddSubmittedEvent = (newEvent: HistoricalEvent) => {
    setLocalState((prev) => {
      const next: LocalArchiveState = {
        ...prev,
        submittedEvents: [newEvent, ...prev.submittedEvents.filter((e) => e.id !== newEvent.id)],
      };
      saveLocalArchiveState(next);
      setEvents(mergeArchiveEvents(eventsRaw as HistoricalEvent[], next));
      return next;
    });
  };

  const handlePromoteEvent = (eventId: string) => {
    setLocalState((prev) => {
      const target = events.find((e) => e.id === eventId);
      if (!target || !evaluatePublishGate(target).allowed) return prev;
      const promotedIds = prev.promotedIds.includes(eventId)
        ? prev.promotedIds
        : [...prev.promotedIds, eventId];
      const next: LocalArchiveState = {
        ...prev,
        promotedIds,
      };
      saveLocalArchiveState(next);
      setEvents(mergeArchiveEvents(eventsRaw as HistoricalEvent[], next));
      return next;
    });
  };

  const handleResetLocalChanges = () => {
    clearLocalArchiveState();
    const empty: LocalArchiveState = { submittedEvents: [], promotedIds: [] };
    setLocalState(empty);
    setEvents(eventsRaw as HistoricalEvent[]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F6F1] text-[#1C1917]">
      <TopNav
        activeSection={activeSection}
        onSelectSection={(sec) => {
          setActiveSection(sec);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenSubmit={() => setSubmitModalOpen(true)}
        lang={lang}
      />

      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-4">
        {/* Editorial Exhibition Showcase Banner on Atlas View */}
        {activeSection === 'atlas' && (
          <ExhibitionBanner
            lang={lang}
            publicCount={publicEvents.length}
            sourcesCount={sources.length}
            matrixPercent={matrixSummary.completionPercent}
            gapVerifiedCount={gapVerifiedCount}
            gapTotalCount={auditItems.length}
            onStartGuidedStory={() => {
              setStoriesSubTab('stories');
              setActiveSection('debates');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onExploreHeritage={() => {
              setStoriesSubTab('heritage');
              setActiveSection('debates');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onFocusAnimatedRoutes={() => {
              setShowMapRoutes(true);
              mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          />
        )}

        {/* Compact Masthead & Operational Summary Strip (Centuries & Database) */}
        {(activeSection === 'centuries' || activeSection === 'database') && (
          <section className="border-b border-[#DDD7CB] pb-4 space-y-2.5">
            <div className="max-w-4xl">
              <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#78716C]">
                Historical Atlas &amp; Sourced Archival Record · 700 CE – 2025 CE
              </p>
              <h1 className="font-serif text-2xl sm:text-3xl lg:text-[38px] font-semibold text-[#1C1917] leading-[1.12] mt-1">
                {t.heroTitle}
              </h1>
              <p className="text-sm text-[#44403C] mt-2 leading-relaxed max-w-3xl">
                {t.heroSubtitle}
              </p>
            </div>

            {/* Quiet Operational Archive Strip (Unboxed typographic metadata, zero pills) */}
            <div className="pt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#57534E] font-mono tabular-nums">
              <span>
                <strong className="text-[#1C1917]">{publicEvents.length}</strong> {t.statDualSourced}
              </span>
              <span aria-hidden="true" className="hidden sm:inline text-[#C7BFA9]">
                ·
              </span>
              <span>
                <strong className="text-[#1C1917]">{sources.length}</strong> {t.statSources}
              </span>
              <span aria-hidden="true" className="hidden sm:inline text-[#C7BFA9]">
                ·
              </span>
              <span>
                {t.statMatrix}: <strong className="text-[#1C1917]">{matrixSummary.completionPercent}%</strong>{' '}
                ({t.statNoBlank})
              </span>
              <span aria-hidden="true" className="hidden sm:inline text-[#C7BFA9]">
                ·
              </span>
              <span>
                {t.statGapAudit}:{' '}
                <strong className="text-[#14532D]">
                  {gapVerifiedCount}/{auditItems.length}
                </strong>{' '}
                {t.statVerified}
              </span>
            </div>
          </section>
        )}

        {/* Shared Multi-Facet Filter Bar for Atlas, Centuries & Database */}
        {(activeSection === 'atlas' ||
          activeSection === 'centuries' ||
          activeSection === 'database') && (
          <MapFilterBar
            filters={filters}
            eras={eras}
            lang={lang}
            onChangeLang={setLang}
            onUpdateFilters={handleUpdateFilters}
            onReset={handleResetFilters}
            totalMatching={filteredEvents.length}
            totalPublished={publicEvents.length}
          />
        )}

        {/* Active View Content */}
        <motion.div
          key={activeSection}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        >
          {activeSection === 'atlas' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                {/* Primary Visual Focal Anchor: Interactive Cartographic Atlas (8 cols) */}
                <div ref={mapSectionRef} className="xl:col-span-8 scroll-mt-20">
                  <HistoricalMap
                    events={filteredEvents}
                    sources={sources}
                    lang={lang}
                    yearCeiling={filters.yearCeiling}
                    filterByYear={filters.filterByYear}
                    onYearChange={(year) => handleUpdateFilters({ yearCeiling: year })}
                    onToggleFilterByYear={(enabled) =>
                      handleUpdateFilters({ filterByYear: enabled })
                    }
                    isPlayingSpread={isPlayingSpread}
                    onTogglePlaySpread={handleTogglePlaySpread}
                    selectedEventId={selectedEventId}
                    onSelectEvent={(ev) => setSelectedEventId(ev.id)}
                    onSelectEventById={(id) => setSelectedEventId(id)}
                    onHighlightEventId={setHighlightedEventId}
                    showRoutesExternal={showMapRoutes}
                    onToggleRoutesExternal={setShowMapRoutes}
                  />
                </div>

                {/* Chronological Index Rail (4 cols) */}
                <aside
                  aria-label="Chronological index of matching historical records"
                  className="xl:col-span-4 bg-white border border-[#DDD7CB] rounded-sm overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-[#DDD7CB] bg-[#FAF8F4] flex items-center justify-between gap-2">
                    <h2 className="font-serif text-lg font-semibold text-[#1C1917]">
                      {t.chronologicalIndex}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveSection('database')}
                      className="text-xs font-medium text-[#1E3A8A] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                    >
                      {t.fullTable}
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>

                  {filteredEvents.length === 0 ? (
                    <div className="p-6 text-sm text-[#57534E] text-center">{t.noEventsMatch}</div>
                  ) : (
                    <ul className="divide-y divide-[#EFECE4] max-h-[675px] overflow-y-auto">
                      {filteredEvents.map((ev) => {
                        const isSelected =
                          selectedEventId === ev.id || highlightedEventId === ev.id;
                        return (
                          <li key={ev.id}>
                            <button
                              type="button"
                              onClick={() => setSelectedEventId(ev.id)}
                              className={`w-full text-left px-4 py-3 transition-colors hover:bg-[#FAF8F4] ${
                                isSelected ? 'bg-[#F4EFE6]' : ''
                              }`}
                            >
                              <div className="text-[11px] font-mono tabular-nums text-[#78716C] flex items-center justify-between gap-2">
                                <span>{ev.date_display}</span>
                                <span>{getRegionLabel(ev.region, lang)}</span>
                              </div>
                              <div className="font-serif text-[17px] font-semibold text-[#1C1917] mt-1 leading-snug">
                                {lang === 'hi' ? ev.title_hi : ev.title}
                              </div>
                              <div className="mt-1.5 text-xs text-[#57534E] flex flex-wrap items-center gap-x-2 gap-y-0.5">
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
                                  {formatCasualtyRange(
                                    ev.casualty_range.low,
                                    ev.casualty_range.high
                                  )}
                                </span>
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </aside>
              </div>

              {/* High-Fidelity D3 Centuries Density View */}
              <CenturiesView
                events={filteredEvents}
                eras={eras}
                lang={lang}
                activeTypeFilter={filters.type}
                onSelectEvent={(ev) => setSelectedEventId(ev.id)}
                onSelectType={(typeId) => handleUpdateFilters({ type: typeId })}
                onInspectWindowOnMap={(endYear) => {
                  setIsPlayingSpread(false);
                  handleUpdateFilters({ filterByYear: true, yearCeiling: endYear });
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onOpenFullCenturiesView={() => {
                  setActiveSection('centuries');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                compact
              />

              {/* Illustrated Regional Impact Infographic Cards */}
              <RegionalImpactGrid
                events={filteredEvents}
                lang={lang}
                activeRegionFilter={filters.region}
                onSelectRegion={(regionId) => {
                  handleUpdateFilters({ region: regionId });
                  mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                onOpenEventById={(id) => setSelectedEventId(id)}
              />

              {/* Temple Heritage & Architecture Visual Cards Showcase */}
              <TempleHeritageShowcaseSection
                events={publicEvents}
                lang={lang}
                onSelectEvent={(ev) => setSelectedEventId(ev.id)}
                onOpenFullGallery={handleOpenHeritageGallery}
              />

              {/* Quantitative Visual Analytics & Cross-Filtering Dashboard */}
              <AnalyticsDashboard
                events={filteredEvents}
                lang={lang}
                activeTypeFilter={filters.type}
                activeRegionFilter={filters.region}
                activePerpetratorFilter={filters.perpetratorCategory}
                onSelectCentury={(centuryEndYear) => {
                  setIsPlayingSpread(false);
                  handleUpdateFilters({ filterByYear: true, yearCeiling: centuryEndYear });
                }}
                onSelectType={(typeId) => handleUpdateFilters({ type: typeId })}
                onSelectRegion={(regionId) => handleUpdateFilters({ region: regionId })}
                onSelectPerpetrator={(cat) => handleUpdateFilters({ perpetratorCategory: cat })}
                hideCenturyHistogram
              />
            </div>
          )}

          {activeSection === 'centuries' && (
            <CenturiesView
              events={filteredEvents}
              eras={eras}
              lang={lang}
              activeTypeFilter={filters.type}
              onSelectEvent={(ev) => setSelectedEventId(ev.id)}
              onSelectType={(typeId) => handleUpdateFilters({ type: typeId })}
              onInspectWindowOnMap={(endYear) => {
                setIsPlayingSpread(false);
                handleUpdateFilters({ filterByYear: true, yearCeiling: endYear });
                setActiveSection('atlas');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
          )}

          {activeSection === 'database' && (
            <EventDatabaseView
              events={filteredEvents}
              eras={eras}
              lang={lang}
              onSelectEvent={(ev) => setSelectedEventId(ev.id)}
            />
          )}

          {activeSection === 'debates' && (
            <ErasAndDebatesView
              eras={eras}
              events={publicEvents}
              lang={lang}
              activeSubTab={storiesSubTab}
              selectedHeritageSiteId={selectedHeritageSiteId}
              onChangeSubTab={setStoriesSubTab}
              onExploreEraOnMap={handleExploreEraOnMap}
              onSelectEvent={(ev) => setSelectedEventId(ev.id)}
            />
          )}

          {activeSection === 'completeness' && (
            <CompletenessCMSView
              events={events}
              eras={eras}
              sources={sources}
              lang={lang}
              localChangesCount={localChangesCount}
              onResetLocalChanges={handleResetLocalChanges}
              onSelectEvent={(ev) => setSelectedEventId(ev.id)}
              onPromoteEvent={handlePromoteEvent}
              onOpenSubmit={() => setSubmitModalOpen(true)}
            />
          )}

          {activeSection === 'archive' && <ArchiveAndMethodologyView sources={sources} />}
        </motion.div>
      </main>

      {/* Quiet Institutional Footer */}
      <footer className="mt-10 border-t border-[#DDD7CB] bg-[#F3EFE7]">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs text-[#57534E]">
          <div className="max-w-xl space-y-1">
            <div className="font-serif text-base font-semibold text-[#1C1917]">
              {t.footerTitle}
            </div>
            <p className="leading-relaxed">{t.footerNote}</p>
          </div>
          <div className="flex flex-wrap items-center gap-5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveSection('completeness')}
              className="hover:text-[#1C1917] hover:underline"
            >
              {t.footerCompleteness}
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('archive')}
              className="hover:text-[#1C1917] hover:underline"
            >
              {t.footerMethodology}
            </button>
            <button
              type="button"
              onClick={() => setSubmitModalOpen(true)}
              className="hover:text-[#1C1917] hover:underline"
            >
              {t.footerContribute}
            </button>
          </div>
        </div>
      </footer>

      {/* Event Accession Dossier Modal */}
      <EventDetailModal
        event={selectedEvent}
        sources={sources}
        lang={lang}
        onClose={() => setSelectedEventId(null)}
        onInspectHeritageSite={(siteId) => handleOpenHeritageGallery(siteId)}
      />

      {/* Submit Event / Contribution Modal */}
      <SubmitEventModal
        open={submitModalOpen}
        eras={eras}
        sources={sources}
        lang={lang}
        onClose={() => setSubmitModalOpen(false)}
        onSubmitEvent={handleAddSubmittedEvent}
      />
    </div>
  );
}
