import { Search, RotateCcw } from 'lucide-react';
import type { FilterState, HistoricalEra, Language } from '../types/archive';
import {
  ALL_EVENT_TYPES,
  CONFIDENCE_LABELS,
  PERPETRATOR_CATEGORIES,
  REGIONS,
  TARGET_SCOPE_LABELS,
} from '../lib/constants';
import { UI_STRINGS } from '../lib/i18n';

interface MapFilterBarProps {
  filters: FilterState;
  eras: HistoricalEra[];
  lang: Language;
  onChangeLang: (lang: Language) => void;
  onUpdateFilters: (patch: Partial<FilterState>) => void;
  onReset: () => void;
  totalMatching: number;
  totalPublished: number;
}

export function MapFilterBar({
  filters,
  eras,
  lang,
  onChangeLang,
  onUpdateFilters,
  onReset,
  totalMatching,
  totalPublished,
}: MapFilterBarProps) {
  const t = UI_STRINGS[lang];

  const hasActiveFilter =
    filters.era !== 'all' ||
    filters.region !== 'all' ||
    filters.type !== 'all' ||
    filters.perpetratorCategory !== 'all' ||
    filters.confidence !== 'all' ||
    filters.targetScope !== 'all' ||
    filters.search.trim().length > 0 ||
    filters.filterByYear ||
    !filters.includeContextual;

  return (
    <section
      aria-label="Archive filters and language controls"
      className="bg-white border border-[#DDD7CB] px-3.5 py-3 rounded-sm space-y-2.5"
    >
      {/* Row 1: Search, Matching Count & Bilingual Toggle */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <label htmlFor="archive-search-input" className="sr-only">
            Search historical archive
          </label>
          <input
            id="archive-search-input"
            type="search"
            value={filters.search}
            onChange={(e) => onUpdateFilters({ search: e.target.value })}
            placeholder={t.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#FAF8F4] border border-[#DDD7CB] rounded-sm text-[#1C1917] placeholder:text-[#78716C] focus:outline-none focus:border-[#7C2D12]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span
            data-testid="filtered-summary-count"
            className="text-xs font-mono tabular-nums text-[#57534E]"
          >
            {t.showingRecords} {totalMatching} / {totalPublished} {t.publishedRecords}
          </span>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#7C2D12] hover:bg-[#EFECE4] rounded-sm transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              {t.resetFilters}
            </button>
          )}

          {/* Bilingual Segmented Control (lives in Workspace Toolbar, not TopNav) */}
          <div
            role="group"
            aria-label="Interface language"
            className="inline-flex items-center p-0.5 bg-[#EFECE4] border border-[#DDD7CB] rounded-sm"
          >
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              aria-pressed={lang === 'en'}
              className={`px-2.5 py-1 text-xs font-medium rounded-xs transition-colors whitespace-nowrap ${
                lang === 'en'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('hi')}
              aria-pressed={lang === 'hi'}
              className={`px-2.5 py-1 text-xs font-medium rounded-xs transition-colors whitespace-nowrap ${
                lang === 'hi'
                  ? 'bg-white text-[#1C1917] shadow-xs'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              हिंदी
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Structured Filter Selects */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        <div>
          <label htmlFor="filter-era" className="block text-[11px] font-medium text-[#57534E] mb-1">
            {t.filterEraLabel}
          </label>
          <select
            id="filter-era"
            value={filters.era}
            onChange={(e) => onUpdateFilters({ era: e.target.value })}
            className="w-full px-2.5 py-1.5 text-xs bg-[#FAF8F4] border border-[#DDD7CB] rounded-sm text-[#1C1917] focus:outline-none focus:border-[#7C2D12]"
          >
            <option value="all">{t.allEras}</option>
            {eras.map((era) => (
              <option key={era.id} value={era.id}>
                {lang === 'hi' ? era.name_hi : era.name} ({era.start_year}–{era.end_year})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-region"
            className="block text-[11px] font-medium text-[#57534E] mb-1"
          >
            {t.filterRegionLabel}
          </label>
          <select
            id="filter-region"
            value={filters.region}
            onChange={(e) => onUpdateFilters({ region: e.target.value })}
            className="w-full px-2.5 py-1.5 text-xs bg-[#FAF8F4] border border-[#DDD7CB] rounded-sm text-[#1C1917] focus:outline-none focus:border-[#7C2D12]"
          >
            <option value="all">{t.allRegions}</option>
            {REGIONS.map((r) => (
              <option key={r.id} value={r.id}>
                {r[lang]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="filter-type" className="block text-[11px] font-medium text-[#57534E] mb-1">
            {t.filterTypeLabel}
          </label>
          <select
            id="filter-type"
            value={filters.type}
            onChange={(e) => onUpdateFilters({ type: e.target.value })}
            className="w-full px-2.5 py-1.5 text-xs bg-[#FAF8F4] border border-[#DDD7CB] rounded-sm text-[#1C1917] focus:outline-none focus:border-[#7C2D12]"
          >
            <option value="all">{t.allForms}</option>
            {ALL_EVENT_TYPES.map((et) => (
              <option key={et.id} value={et.id}>
                {et[lang]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-perpetrator"
            className="block text-[11px] font-medium text-[#57534E] mb-1"
          >
            {t.filterActorLabel}
          </label>
          <select
            id="filter-perpetrator"
            value={filters.perpetratorCategory}
            onChange={(e) => onUpdateFilters({ perpetratorCategory: e.target.value })}
            className="w-full px-2.5 py-1.5 text-xs bg-[#FAF8F4] border border-[#DDD7CB] rounded-sm text-[#1C1917] focus:outline-none focus:border-[#7C2D12]"
          >
            <option value="all">{t.allActors}</option>
            {PERPETRATOR_CATEGORIES.map((p) => (
              <option key={p.id} value={p.id}>
                {p[lang]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-confidence"
            className="block text-[11px] font-medium text-[#57534E] mb-1"
          >
            {t.filterConfidenceLabel}
          </label>
          <select
            id="filter-confidence"
            value={filters.confidence}
            onChange={(e) => onUpdateFilters({ confidence: e.target.value })}
            className="w-full px-2.5 py-1.5 text-xs bg-[#FAF8F4] border border-[#DDD7CB] rounded-sm text-[#1C1917] focus:outline-none focus:border-[#7C2D12]"
          >
            <option value="all">{t.allConfidence}</option>
            {Object.entries(CONFIDENCE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v[lang]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-scope"
            className="block text-[11px] font-medium text-[#57534E] mb-1"
          >
            {t.filterScopeLabel}
          </label>
          <select
            id="filter-scope"
            value={filters.targetScope}
            onChange={(e) => onUpdateFilters({ targetScope: e.target.value })}
            className="w-full px-2.5 py-1.5 text-xs bg-[#FAF8F4] border border-[#DDD7CB] rounded-sm text-[#1C1917] focus:outline-none focus:border-[#7C2D12]"
          >
            <option value="all">{t.allScopes}</option>
            {Object.entries(TARGET_SCOPE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v[lang]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Row 3: Contextual Balance Toggle */}
      <div className="pt-2 border-t border-[#EFECE4] flex items-center justify-between flex-wrap gap-2">
        <label className="inline-flex items-center gap-2 text-xs text-[#44403C] cursor-pointer">
          <input
            type="checkbox"
            checked={filters.includeContextual}
            onChange={(e) => onUpdateFilters({ includeContextual: e.target.checked })}
            className="accent-[#1E3A8A] w-3.5 h-3.5"
          />
          <span>{t.includeContextual}</span>
        </label>
      </div>
    </section>
  );
}
