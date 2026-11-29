import { ArrowRight, Scale } from 'lucide-react';
import memorialData from '../data/memorialAndErrata.json';
import type { HistoricalEra, HistoricalEvent, Language } from '../types/archive';

interface ErasAndDebatesViewProps {
  eras: HistoricalEra[];
  events: HistoricalEvent[];
  lang: Language;
  onExploreEraOnMap: (eraId: string) => void;
  onSelectEvent: (event: HistoricalEvent) => void;
}

export function ErasAndDebatesView({
  eras,
  events,
  lang,
  onExploreEraOnMap,
  onSelectEvent,
}: ErasAndDebatesViewProps) {
  const contestedEvents = events.filter(
    (e) => e.historians_positions && e.historians_positions.length > 0
  );

  return (
    <div className="space-y-12">
      {/* Section 1: Chronological Eras Overview */}
      <section aria-label="Historical Eras Overview">
        <div className="border-b border-[#DDD7CB] pb-4 mb-6">
          <p className="text-xs font-mono uppercase tracking-widest text-[#78716C]">
            Chronological Architecture · 700 CE – 2025 CE
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-1">
            Historical Eras Overview
          </h2>
          <p className="text-sm text-[#57534E] mt-1.5 max-w-3xl leading-relaxed">
            Spanning thirteen centuries across undivided South Asia, the archive tracks distinct
            political regimes—including early Arab and Ghaznavid campaigns, Delhi and regional
            sultanates, Portuguese colonial rule, the Mughal empire, British East India Company and
            Crown administration, Partition, and contemporary post-1947 states.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {eras.map((era, idx) => {
            const eraEvents = events.filter((e) => e.era === era.id);
            const targetedCount = eraEvents.filter(
              (e) => e.target_scope === 'Hindus specifically targeted'
            ).length;
            const broadCount = eraEvents.filter(
              (e) => e.target_scope === 'Indians broadly (Hindus among victims)'
            ).length;
            const contextualCount = eraEvents.filter((e) => e.is_contextual).length;

            return (
              <article
                key={era.id}
                className="bg-white border border-[#DDD7CB] p-5 rounded-sm flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs font-mono text-[#78716C] tabular-nums flex items-center justify-between gap-2">
                    <span>
                      {String(idx + 1).padStart(2, '0')}. {era.start_year}–{era.end_year} CE
                    </span>
                    <span className="text-[#1C1917] font-medium">
                      {eraEvents.length} {eraEvents.length === 1 ? 'record' : 'records'}
                    </span>
                  </div>

                  <h3 className="font-serif text-xl font-semibold text-[#1C1917] mt-2 leading-snug">
                    {lang === 'hi' ? era.name_hi : era.name}
                  </h3>

                  <p className="text-sm text-[#44403C] mt-2.5 leading-relaxed">
                    {lang === 'hi' ? era.summary_hi : era.summary}
                  </p>

                  <ul className="mt-4 pt-3 border-t border-[#EFECE4] space-y-1.5 text-xs text-[#57534E]">
                    {era.key_dynamics.map((dyn) => (
                      <li key={dyn} className="leading-snug">
                        – {dyn}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-5 pt-3 border-t border-[#EFECE4] flex items-center justify-between gap-2">
                  <div className="text-[11px] font-mono text-[#78716C] tabular-nums">
                    {targetedCount} targeted · {broadCount} broad
                    {contextualCount > 0 ? ` · ${contextualCount} contextual` : ''}
                  </div>
                  <button
                    type="button"
                    onClick={() => onExploreEraOnMap(era.id)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#7C2D12] hover:underline whitespace-nowrap shrink-0"
                  >
                    Filter on Atlas
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 2: Historians' Debate Panel */}
      <section aria-label="Historians' Debate Panel" className="pt-4">
        <div className="border-b border-[#DDD7CB] pb-4 mb-6">
          <p className="text-xs font-mono uppercase tracking-widest text-[#78716C]">
            Historiographical Pluralism
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-1 flex items-center gap-2.5">
            <Scale className="w-6 h-6 text-[#1E3A8A] shrink-0" aria-hidden="true" />
            Historians’ Debate Panel
          </h2>
          <p className="text-sm text-[#57534E] mt-1.5 max-w-3xl leading-relaxed">
            Serious historical scholarship rarely speaks with a single voice. On contested events
            and structural interpretations—such as temple desecration motives, medieval casualty
            rhetoric, and British colonial famine causation—the archive presents the documented
            arguments of Richard Eaton, Romila Thapar, André Wink, David Lorenzen, Cynthia Talbot,
            Irfan Habib, Meenakshi Jain, Amartya Sen, Mike Davis, and Ian Talbot side by side.
          </p>
        </div>

        {/* Thematic Debates */}
        <div className="space-y-6">
          {memorialData.historians_debates_overview.map((debate) => (
            <article
              key={debate.id}
              className="bg-white border border-[#DDD7CB] p-6 rounded-sm"
            >
              <h3 className="font-serif text-2xl font-semibold text-[#1C1917]">
                {debate.topic}
              </h3>
              <p className="text-sm text-[#57534E] mt-1.5 max-w-3xl leading-relaxed">
                {debate.summary}
              </p>

              <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-[#EFECE4]">
                {debate.positions.map((pos) => (
                  <div key={pos.scholar}>
                    <h4 className="text-xs font-semibold text-[#1E3A8A] uppercase tracking-wide">
                      {pos.scholar}
                    </h4>
                    <p className="text-sm text-[#292524] mt-1.5 leading-relaxed">{pos.thesis}</p>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>

        {/* Contested Individual Event Case Studies */}
        <div className="mt-8">
          <h3 className="font-serif text-2xl font-semibold text-[#1C1917] mb-4">
            Event-Specific Historiographical Case Files
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {contestedEvents.map((ev) => (
              <article
                key={ev.id}
                className="bg-[#FAF8F4] border border-[#DDD7CB] p-5 rounded-sm flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs font-mono text-[#78716C]">{ev.date_display}</div>
                  <h4 className="font-serif text-lg font-semibold text-[#1C1917] mt-1">
                    {lang === 'hi' ? ev.title_hi : ev.title}
                  </h4>
                  <p className="text-xs text-[#57534E] mt-2 leading-relaxed">{ev.debate_note}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectEvent(ev)}
                  className="mt-4 pt-3 border-t border-[#E5DFD3] text-left text-xs font-medium text-[#1E3A8A] hover:underline inline-flex items-center gap-1"
                >
                  Read {ev.historians_positions?.length} Scholarly Positions
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
