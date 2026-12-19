import { useMemo, useState } from 'react';
import { ArrowRight, Compass } from 'lucide-react';
import type { HistoricalEvent, Language, RegionId } from '../types/archive';
import { buildRegionalImpactCards } from '../lib/visualStories';
import { RegionalMotifSvg } from './ArchivalIllustrations';

interface RegionalImpactGridProps {
  events: HistoricalEvent[];
  lang: Language;
  activeRegionFilter: string;
  onSelectRegion: (regionId: RegionId | 'all') => void;
  onOpenEventById: (eventId: string) => void;
}

export function RegionalImpactGrid({
  events,
  lang,
  activeRegionFilter,
  onSelectRegion,
  onOpenEventById,
}: RegionalImpactGridProps) {
  const [showAll, setShowAll] = useState(false);

  const cards = useMemo(() => buildRegionalImpactCards(events, lang), [events, lang]);
  const visibleCards = showAll ? cards : cards.slice(0, 8);

  if (cards.length === 0) return null;

  return (
    <section
      data-testid="regional-impact-grid"
      aria-label="Illustrated Regional Impact Infographic Cards across Undivided Bharat"
      className="space-y-5 pt-2"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#DDD7CB] pb-3.5">
        <div>
          <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#78716C]">
            Geographic Infographic Profiles · Undivided Bharat
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1 flex items-center gap-2">
            <Compass className="w-5 h-5 text-[#7C2D12] shrink-0" aria-hidden="true" />
            Illustrated Regional Impact Cards
          </h2>
        </div>

        <div className="flex items-center gap-4 text-xs text-[#57534E]">
          <span className="font-mono tabular-nums">
            <strong className="text-[#1C1917]">{cards.length}</strong> documented regions active
          </span>
          {cards.length > 8 && (
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="font-medium text-[#1E3A8A] hover:underline whitespace-nowrap"
            >
              {showAll ? 'Show Top 8 Regions' : `View All ${cards.length} Regions`}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {visibleCards.map((card) => {
          const isActive = activeRegionFilter === card.regionId;
          const total = Math.max(1, card.eventCount);
          const targetedPct = (card.targetedCount / total) * 100;
          const broadPct = (card.broadCount / total) * 100;
          const contextPct = (card.contextualCount / total) * 100;

          return (
            <article
              key={card.regionId}
              className={`bg-white border rounded-sm p-4 flex flex-col justify-between transition-colors ${
                isActive ? 'border-[#7C2D12] bg-[#FCF9F3]' : 'border-[#DDD7CB] hover:border-[#B9AE9A]'
              }`}
            >
              <div className="space-y-3">
                {/* Motif Emblem + Region Title & Tabular Count */}
                <div className="flex items-start gap-3">
                  <RegionalMotifSvg motif={card.motif} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-mono tabular-nums text-[#78716C]">
                      {card.earliestYear}–{card.latestYear} CE
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-[#1C1917] leading-tight truncate">
                      {card.label}
                    </h3>
                    <div className="text-xs font-mono tabular-nums text-[#7C2D12] mt-0.5">
                      {card.eventCount} {card.eventCount === 1 ? 'record' : 'records'}
                    </div>
                  </div>
                </div>

                {/* Target Scope Micro Stacked Proportion Bar */}
                <div className="space-y-1">
                  <div className="h-1.5 w-full bg-[#EFECE4] rounded-xs overflow-hidden flex">
                    {card.targetedCount > 0 && (
                      <div
                        style={{ width: `${targetedPct}%` }}
                        className="h-full bg-[#9A3412]"
                        title={`Hindus specifically targeted: ${card.targetedCount}`}
                      />
                    )}
                    {card.broadCount > 0 && (
                      <div
                        style={{ width: `${broadPct}%` }}
                        className="h-full bg-[#B45309]/75"
                        title={`Indians broadly: ${card.broadCount}`}
                      />
                    )}
                    {card.contextualCount > 0 && (
                      <div
                        style={{ width: `${contextPct}%` }}
                        className="h-full bg-[#1E3A8A]"
                        title={`Contextual balance: ${card.contextualCount}`}
                      />
                    )}
                  </div>
                  <div className="text-[10px] font-mono tabular-nums text-[#78716C] flex items-center justify-between gap-1">
                    <span>{card.targetedCount} targeted</span>
                    <span>{card.broadCount} broad</span>
                    {card.contextualCount > 0 && (
                      <span className="text-[#1E3A8A]">{card.contextualCount} ctx</span>
                    )}
                  </div>
                </div>

                {/* Dominant Documented Form & Featured Record */}
                <div className="pt-2 border-t border-[#EFECE4] space-y-1.5 text-xs">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#78716C] block">
                      Primary Documented Form
                    </span>
                    <span className="text-[#292524] font-medium leading-snug block truncate">
                      {card.dominantTypeLabel}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenEventById(card.featuredEventId)}
                    className="text-left text-[11px] text-[#57534E] hover:text-[#1E3A8A] hover:underline line-clamp-2 leading-snug"
                  >
                    Key dossier: {card.featuredEventTitle}
                  </button>
                </div>
              </div>

              {/* Action Footer */}
              <div className="mt-4 pt-2.5 border-t border-[#EFECE4] flex items-center justify-between gap-2">
                <button
                  type="button"
                  data-testid={`regional-card-filter-${card.regionId}`}
                  onClick={() => onSelectRegion(isActive ? 'all' : card.regionId)}
                  className="text-xs font-medium text-[#7C2D12] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
                >
                  {isActive ? 'Clear Region Filter' : 'Filter Atlas to Region'}
                  <ArrowRight className="w-3 h-3" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
