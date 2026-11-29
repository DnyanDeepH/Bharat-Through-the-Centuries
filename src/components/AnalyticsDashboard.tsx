import { useMemo, useState } from 'react';
import { BarChart3 } from 'lucide-react';
import type {
  EventTypeId,
  HistoricalEvent,
  Language,
  PerpetratorCategory,
  RegionId,
} from '../types/archive';
import {
  buildCenturyHistogram,
  buildEventTypeBreakdown,
  buildPerpetratorBreakdown,
  buildRegionBreakdown,
} from '../lib/analytics';

interface AnalyticsDashboardProps {
  events: HistoricalEvent[];
  lang: Language;
  activeTypeFilter: string;
  activeRegionFilter: string;
  activePerpetratorFilter: string;
  onSelectCentury: (centuryEndYear: number) => void;
  onSelectType: (typeId: EventTypeId | 'all') => void;
  onSelectRegion: (regionId: RegionId | 'all') => void;
  onSelectPerpetrator: (cat: PerpetratorCategory | 'all') => void;
  hideCenturyHistogram?: boolean;
}

export function AnalyticsDashboard({
  events,
  lang,
  activeTypeFilter,
  activeRegionFilter,
  activePerpetratorFilter,
  onSelectCentury,
  onSelectType,
  onSelectRegion,
  onSelectPerpetrator,
  hideCenturyHistogram = false,
}: AnalyticsDashboardProps) {
  const [rightChartMode, setRightChartMode] = useState<'actors' | 'regions'>('actors');

  const centuryBuckets = useMemo(() => buildCenturyHistogram(events), [events]);
  const formRows = useMemo(() => buildEventTypeBreakdown(events, lang), [events, lang]);
  const actorRows = useMemo(() => buildPerpetratorBreakdown(events, lang), [events, lang]);
  const regionRows = useMemo(() => buildRegionBreakdown(events, lang), [events, lang]);

  const maxCenturyTotal = Math.max(1, ...centuryBuckets.map((b) => b.total));
  const maxFormCount = Math.max(1, ...formRows.map((r) => r.count));
  const maxActorCount = Math.max(1, ...actorRows.map((r) => r.count));
  const maxRegionCount = Math.max(1, ...regionRows.map((r) => r.count));

  const targetedTotal = events.filter(
    (e) => e.target_scope === 'Hindus specifically targeted'
  ).length;
  const broadTotal = events.filter(
    (e) => e.target_scope === 'Indians broadly (Hindus among victims)'
  ).length;
  const contextualTotal = events.filter((e) => e.is_contextual).length;

  return (
    <section
      aria-label="Visual Historical Analytics and Cross-Filtering Charts"
      className="space-y-6 pt-2"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#DDD7CB] pb-3.5">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#78716C]">
            Quantitative Visual Analysis · Interactive Cross-Filtering
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#7C2D12] shrink-0" aria-hidden="true" />
            Chronological Waves, Forms &amp; Historical Actors
          </h2>
        </div>

        {/* Clean Unboxed Scope Totals */}
        <div className="text-xs font-mono tabular-nums text-[#57534E] flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>
            <strong className="text-[#9A3412]">{targetedTotal}</strong> Hindus targeted
          </span>
          <span aria-hidden="true" className="hidden sm:inline text-[#C7BFA9]">
            ·
          </span>
          <span>
            <strong className="text-[#78350F]">{broadTotal}</strong> Indians broadly
          </span>
          <span aria-hidden="true" className="hidden sm:inline text-[#C7BFA9]">
            ·
          </span>
          <span>
            <strong className="text-[#1E3A8A]">{contextualTotal}</strong> contextual balance
          </span>
        </div>
      </div>

      {/* Chart 1: Century-by-Century Stacked Chronology Histogram (optional when D3 CenturiesView is rendered) */}
      {!hideCenturyHistogram && (
      <div className="bg-white border border-[#DDD7CB] p-4 sm:p-5 rounded-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
              Documented Records by Century (700 CE – 2025 CE)
            </h3>
            <p className="text-xs text-[#78716C]">
              Click any century column to advance the atlas timeline slider to that century.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#57534E]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[#9A3412] inline-block" aria-hidden="true" />
              Hindus specifically targeted
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[#B45309]/65 inline-block" aria-hidden="true" />
              Indians broadly
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[#1E3A8A] inline-block" aria-hidden="true" />
              Contextual record
            </span>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div
            data-testid="century-histogram"
            className="min-w-[640px] grid grid-cols-14 gap-2 items-end h-44 pt-4 border-b border-[#EFECE4]"
          >
            {centuryBuckets.map((bucket) => {
              const targetH = (bucket.targeted / maxCenturyTotal) * 100;
              const broadH = (bucket.broad / maxCenturyTotal) * 100;
              const contextH = (bucket.contextual / maxCenturyTotal) * 100;
              const centuryEnd = Math.min(2025, bucket.centuryStart + 99);

              return (
                <button
                  key={bucket.centuryStart}
                  type="button"
                  onClick={() => onSelectCentury(centuryEnd)}
                  aria-label={`${bucket.label} (${bucket.centuryStart}–${centuryEnd} CE): ${bucket.total} records`}
                  className="group flex flex-col items-center justify-end h-full focus-visible:outline-2 focus-visible:outline-[#1E3A8A] rounded-xs"
                >
                  <span className="text-[11px] font-mono tabular-nums text-[#57534E] group-hover:text-[#1C1917] mb-1">
                    {bucket.total > 0 ? bucket.total : ''}
                  </span>
                  <div className="w-full max-w-[30px] flex flex-col-reverse justify-start h-[116px] bg-[#F8F6F1] group-hover:bg-[#EFECE4] transition-colors rounded-t-[2px] overflow-hidden">
                    {bucket.targeted > 0 && (
                      <div
                        style={{ height: `${targetH}%` }}
                        className="w-full bg-[#9A3412]"
                      />
                    )}
                    {bucket.broad > 0 && (
                      <div
                        style={{ height: `${broadH}%` }}
                        className="w-full bg-[#B45309]/70"
                      />
                    )}
                    {bucket.contextual > 0 && (
                      <div
                        style={{ height: `${contextH}%` }}
                        className="w-full bg-[#1E3A8A]"
                      />
                    )}
                  </div>
                  <span className="text-[10px] font-mono text-[#78716C] group-hover:text-[#7C2D12] mt-1.5 whitespace-nowrap">
                    {bucket.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
      )}

      {/* Row 2: Two Complementary Horizontal Analytical Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 2: Documented Forms of Persecution & Policy */}
        <div className="bg-white border border-[#DDD7CB] p-4 sm:p-5 rounded-sm">
          <div className="mb-4">
            <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
              Documented Forms &amp; Policy Typology
            </h3>
            <p className="text-xs text-[#78716C]">
              Events may involve multiple forms. Click any bar to cross-filter the atlas.
            </p>
          </div>

          {formRows.length === 0 ? (
            <p className="text-xs text-[#78716C] py-6 text-center">
              No records in current filter view.
            </p>
          ) : (
            <div className="space-y-2.5">
              {formRows.slice(0, 10).map((row) => {
                const active = activeTypeFilter === row.id;
                const widthPct = Math.max(5, Math.round((row.count / maxFormCount) * 100));
                const isContext =
                  row.id === 'contextual_hindu_ruler' || row.id === 'contextual_protection';

                return (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => onSelectType(active ? 'all' : row.id)}
                    className={`w-full text-left group p-1.5 -mx-1.5 rounded-sm transition-colors ${
                      active ? 'bg-[#F4EFE6]' : 'hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`truncate ${
                          active ? 'font-semibold text-[#7C2D12]' : 'text-[#292524]'
                        }`}
                      >
                        {row.label}
                      </span>
                      <span className="font-mono tabular-nums text-[#57534E] shrink-0">
                        {row.count}
                      </span>
                    </div>
                    <div className="mt-1 h-2 w-full bg-[#F1EDE4] rounded-xs overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          isContext ? 'bg-[#1E3A8A]' : 'bg-[#9A3412]'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Chart 3: Historical Actors vs Regional Concentration Toggle */}
        <div className="bg-white border border-[#DDD7CB] p-4 sm:p-5 rounded-sm">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                {rightChartMode === 'actors'
                  ? 'Distribution Across Historical Actors'
                  : 'Regional Concentration (Undivided Bharat)'}
              </h3>
              <p className="text-xs text-[#78716C]">
                Click any bar to cross-filter the atlas by{' '}
                {rightChartMode === 'actors' ? 'actor category' : 'region'}.
              </p>
            </div>

            <div
              role="group"
              aria-label="Breakdown chart dimension"
              className="inline-flex items-center p-0.5 bg-[#EFECE4] border border-[#DDD7CB] rounded-sm shrink-0"
            >
              <button
                type="button"
                onClick={() => setRightChartMode('actors')}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-xs transition-colors whitespace-nowrap ${
                  rightChartMode === 'actors'
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                By Actor
              </button>
              <button
                type="button"
                onClick={() => setRightChartMode('regions')}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-xs transition-colors whitespace-nowrap ${
                  rightChartMode === 'regions'
                    ? 'bg-white text-[#1C1917] shadow-xs'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                By Region
              </button>
            </div>
          </div>

          {rightChartMode === 'actors' ? (
            <div className="space-y-2.5">
              {actorRows.map((row) => {
                const active = activePerpetratorFilter === row.id;
                const widthPct = Math.max(6, Math.round((row.count / maxActorCount) * 100));
                const isContext = row.id === 'hindu_ruler_contextual';
                return (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => onSelectPerpetrator(active ? 'all' : row.id)}
                    className={`w-full text-left p-1.5 -mx-1.5 rounded-sm transition-colors ${
                      active ? 'bg-[#F4EFE6]' : 'hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`truncate ${
                          active ? 'font-semibold text-[#7C2D12]' : 'text-[#292524]'
                        }`}
                      >
                        {row.label}
                      </span>
                      <span className="font-mono tabular-nums text-[#57534E] shrink-0">
                        {row.count}
                      </span>
                    </div>
                    <div className="mt-1 h-2 w-full bg-[#F1EDE4] rounded-xs overflow-hidden">
                      <div
                        className={`h-full transition-all ${
                          isContext ? 'bg-[#1E3A8A]' : 'bg-[#78350F]'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2.5">
              {regionRows.slice(0, 10).map((row) => {
                const active = activeRegionFilter === row.id;
                const widthPct = Math.max(6, Math.round((row.count / maxRegionCount) * 100));
                return (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => onSelectRegion(active ? 'all' : row.id)}
                    className={`w-full text-left p-1.5 -mx-1.5 rounded-sm transition-colors ${
                      active ? 'bg-[#F4EFE6]' : 'hover:bg-[#FAF8F4]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        className={`truncate ${
                          active ? 'font-semibold text-[#7C2D12]' : 'text-[#292524]'
                        }`}
                      >
                        {row.label}
                      </span>
                      <span className="font-mono tabular-nums text-[#57534E] shrink-0">
                        {row.count}
                      </span>
                    </div>
                    <div className="mt-1 h-2 w-full bg-[#F1EDE4] rounded-xs overflow-hidden">
                      <div
                        className="h-full bg-[#9A3412] transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
