import { useMemo, useState } from 'react';
import { ArrowUpDown, Download, ExternalLink } from 'lucide-react';
import type { HistoricalEra, HistoricalEvent, Language } from '../types/archive';
import {
  CONFIDENCE_LABELS,
  formatCasualtyRange,
  getEventTypeLabel,
  getRegionLabel,
} from '../lib/constants';

interface EventDatabaseViewProps {
  events: HistoricalEvent[];
  eras: HistoricalEra[];
  lang: Language;
  onSelectEvent: (event: HistoricalEvent) => void;
}

type SortKey = 'date_start' | 'title' | 'casualty_high' | 'region';

export function EventDatabaseView({
  events,
  eras,
  lang,
  onSelectEvent,
}: EventDatabaseViewProps) {
  const [sortKey, setSortKey] = useState<SortKey>('date_start');
  const [sortAsc, setSortAsc] = useState(true);

  const eraMap = useMemo(() => new Map(eras.map((e) => [e.id, e])), [eras]);

  const sortedEvents = useMemo(() => {
    const copy = [...events];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'date_start') cmp = a.date_start - b.date_start;
      else if (sortKey === 'title') cmp = a.title.localeCompare(b.title);
      else if (sortKey === 'casualty_high') cmp = a.casualty_range.high - b.casualty_range.high;
      else if (sortKey === 'region') cmp = a.region.localeCompare(b.region);
      return sortAsc ? cmp : -cmp;
    });
    return copy;
  }, [events, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((v) => !v);
    } else {
      setSortKey(key);
      setSortAsc(true);
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(sortedEvents, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bharat-archive-filtered-events.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section aria-label="Searchable Event Database" className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DDD7CB] pb-4">
        <div>
          <p className="text-xs font-mono uppercase tracking-widest text-[#78716C]">
            Catalogued Archival Records
          </p>
          <h2 className="font-serif text-3xl font-semibold text-[#1C1917] mt-1">
            Searchable Event Database
          </h2>
          <p className="text-sm text-[#57534E] mt-1 max-w-2xl">
            Every public entry below satisfies the dual-source threshold (at least one primary
            record and one modern scholarly source) with documented casualty ranges and analytical
            target scope tags.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadJson}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border border-[#DDD7CB] bg-white hover:bg-[#EFECE4] text-[#1C1917] rounded-sm transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          Export Filtered JSON ({sortedEvents.length})
        </button>
      </div>

      {sortedEvents.length === 0 ? (
        <div className="bg-white border border-[#DDD7CB] p-10 text-center text-sm text-[#57534E] rounded-sm">
          No published records match the active filters. Adjust or reset filters above to view the
          full archive.
        </div>
      ) : (
        <div className="bg-white border border-[#DDD7CB] rounded-sm overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#DDD7CB] bg-[#FAF8F4] text-xs font-medium text-[#57534E]">
                <th className="py-3 px-4 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('date_start')}
                    className="inline-flex items-center gap-1 hover:text-[#1C1917]"
                  >
                    Date
                    <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => handleSort('title')}
                    className="inline-flex items-center gap-1 hover:text-[#1C1917]"
                  >
                    Event &amp; Actor
                    <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="py-3 px-4 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('region')}
                    className="inline-flex items-center gap-1 hover:text-[#1C1917]"
                  >
                    Region / Era
                    <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="py-3 px-4 whitespace-nowrap">Target Scope &amp; Confidence</th>
                <th className="py-3 px-4 whitespace-nowrap text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('casualty_high')}
                    className="inline-flex items-center gap-1 hover:text-[#1C1917]"
                  >
                    Documented Scale
                    <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right whitespace-nowrap">Dossier</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFECE4]">
              {sortedEvents.map((ev) => {
                const eraObj = eraMap.get(ev.era);
                return (
                  <tr
                    key={ev.id}
                    className="hover:bg-[#FAF8F4] transition-colors align-top"
                  >
                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-[#44403C] whitespace-nowrap">
                      {ev.date_display}
                    </td>
                    <td className="py-3.5 px-4 min-w-[260px]">
                      <button
                        type="button"
                        onClick={() => onSelectEvent(ev)}
                        className="font-serif text-base font-semibold text-[#1C1917] hover:text-[#7C2D12] text-left leading-snug"
                      >
                        {lang === 'hi' ? ev.title_hi : ev.title}
                      </button>
                      <div className="text-xs text-[#57534E] mt-1">{ev.perpetrator}</div>
                      <div className="text-[11px] text-[#78716C] mt-1">
                        {ev.type.map((t) => getEventTypeLabel(t, lang)).join(' · ')}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[#44403C] whitespace-nowrap">
                      <div className="font-medium text-[#1C1917]">
                        {getRegionLabel(ev.region, lang)}
                      </div>
                      <div className="text-[#78716C] mt-0.5 max-w-[180px] truncate">
                        {eraObj ? (lang === 'hi' ? eraObj.name_hi : eraObj.name) : ev.era}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                      <div
                        className={`font-medium ${
                          ev.is_contextual
                            ? 'text-[#1E3A8A]'
                            : ev.target_scope === 'Hindus specifically targeted'
                              ? 'text-[#7C2D12]'
                              : 'text-[#44403C]'
                        }`}
                      >
                        {ev.target_scope}
                      </div>
                      <div className="text-[#78716C] mt-0.5">
                        {CONFIDENCE_LABELS[ev.confidence][lang]} · {ev.primary_sources.length}P /{' '}
                        {ev.modern_sources.length}M sources
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums text-[#1C1917] whitespace-nowrap">
                      {formatCasualtyRange(ev.casualty_range.low, ev.casualty_range.high)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectEvent(ev)}
                        aria-label={`Inspect dossier for ${ev.title}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] hover:underline"
                      >
                        Inspect
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
