import { useEffect, useState } from 'react';
import { X, Link2, Check, AlertTriangle, BookOpen, Scale } from 'lucide-react';
import type { HistoricalEvent, Language, SourceEntry } from '../types/archive';
import {
  CONFIDENCE_LABELS,
  formatCasualtyRange,
  getEventTypeLabel,
  getRegionLabel,
  TARGET_SCOPE_LABELS,
} from '../lib/constants';
import { buildShareableEventUrl } from '../lib/filters';
import { UI_STRINGS } from '../lib/i18n';

interface EventDetailModalProps {
  event: HistoricalEvent | null;
  sources: SourceEntry[];
  lang: Language;
  onClose: () => void;
}

export function EventDetailModal({
  event,
  sources,
  lang,
  onClose,
}: EventDetailModalProps) {
  const [copied, setCopied] = useState(false);
  const t = UI_STRINGS[lang];

  useEffect(() => {
    if (!event) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [event, onClose]);

  if (!event) return null;

  const sourceMap = new Map(sources.map((s) => [s.id, s]));

  const handleCopyShareUrl = async () => {
    const shareUrl = buildShareableEventUrl(window.location.href, event.id);
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Clipboard fallback in restricted iframe
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-modal-title"
      className="fixed inset-0 z-50 bg-[#1C1917]/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <article className="bg-[#FBF9F5] border border-[#DDD7CB] w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-sm shadow-xl">
        {/* Sticky Accession Header */}
        <div className="sticky top-0 z-10 bg-[#FBF9F5] border-b border-[#DDD7CB] px-5 sm:px-7 py-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs font-mono text-[#78716C] flex flex-wrap items-center gap-2">
              <span>ACC. {event.id.toUpperCase()}</span>
              <span aria-hidden="true">·</span>
              <span>{event.date_display}</span>
              <span aria-hidden="true">·</span>
              <span>{getRegionLabel(event.region, lang)}</span>
            </div>
            <h2
              id="event-modal-title"
              className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917] mt-1 leading-tight"
            >
              {lang === 'hi' ? event.title_hi : event.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyShareUrl}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#DDD7CB] bg-white hover:bg-[#EFECE4] text-[#1C1917] rounded-sm transition-colors whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#14532D]" aria-hidden="true" />
                  {t.linkCopied}
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                  {t.copyLink}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close event dossier"
              className="p-2 text-[#57534E] hover:text-[#1C1917] hover:bg-[#EFECE4] rounded-sm transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="px-5 sm:px-7 py-6 space-y-7">
          {/* Structured Museum Accession Definition Grid */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4 border-b border-[#DDD7CB] pb-6 text-sm">
            <div>
              <dt className="text-xs text-[#78716C] uppercase tracking-wider font-medium">
                {t.targetScopeLabel}
              </dt>
              <dd className="mt-1 font-medium text-[#1C1917]">
                {TARGET_SCOPE_LABELS[event.target_scope][lang]}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#78716C] uppercase tracking-wider font-medium">
                {t.confidenceLabel}
              </dt>
              <dd className="mt-1 font-medium text-[#1C1917]">
                {CONFIDENCE_LABELS[event.confidence][lang]}
                <span className="text-xs text-[#78716C] font-normal ml-2">
                  ({event.status})
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#78716C] uppercase tracking-wider font-medium">
                {t.perpetratorLabel}
              </dt>
              <dd className="mt-1 text-[#292524]">{event.perpetrator}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#78716C] uppercase tracking-wider font-medium">
                Victims / Affected Communities
              </dt>
              <dd className="mt-1 text-[#292524]">{event.victims}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#78716C] uppercase tracking-wider font-medium">
                Location &amp; Coordinates
              </dt>
              <dd className="mt-1 text-[#292524]">
                {event.place}{' '}
                <span className="font-mono text-xs text-[#78716C] tabular-nums">
                  ({event.lat.toFixed(3)}°N, {event.lng.toFixed(3)}°E)
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#78716C] uppercase tracking-wider font-medium">
                Date Precision &amp; Uncertainty
              </dt>
              <dd className="mt-1 text-[#292524]">{event.date_uncertainty}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-[#78716C] uppercase tracking-wider font-medium">
                {t.casualtyRangeLabel}
              </dt>
              <dd className="mt-1">
                <span className="font-mono text-base font-medium tabular-nums text-[#7C2D12]">
                  {formatCasualtyRange(event.casualty_range.low, event.casualty_range.high)}
                </span>
                <p className="text-xs text-[#57534E] mt-1 leading-relaxed">
                  Basis: {event.casualty_range.basis}
                </p>
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-[#78716C] uppercase tracking-wider font-medium">
                Documented Forms
              </dt>
              <dd className="mt-1 text-xs text-[#44403C] flex flex-wrap gap-x-2 gap-y-1">
                {event.type.map((typeId, idx) => (
                  <span key={typeId}>
                    {getEventTypeLabel(typeId, lang)}
                    {idx < event.type.length - 1 && (
                      <span className="ml-2 text-[#A8A29E]" aria-hidden="true">
                        /
                      </span>
                    )}
                  </span>
                ))}
              </dd>
            </div>
          </dl>

          {/* Main Historical Summary */}
          <section>
            <h3 className="font-serif text-xl font-semibold text-[#1C1917] mb-2">
              Historical Summary
            </h3>
            <p className="text-[15px] leading-relaxed text-[#292524] max-w-prose">
              {lang === 'hi' ? event.summary_hi : event.summary}
            </p>
          </section>

          {/* Primary & Modern Scholarly Sources */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-[#DDD7CB]">
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#1C1917] flex items-center gap-2 mb-3">
                <BookOpen className="w-4 h-4 text-[#7C2D12]" aria-hidden="true" />
                {t.primarySources}
              </h3>
              {event.primary_sources.length === 0 ? (
                <p className="text-xs text-[#9A3412]">
                  No primary source verified — record restricted from public map.
                </p>
              ) : (
                <ul className="space-y-3 text-sm text-[#292524]">
                  {event.primary_sources.map((src, i) => {
                    const meta = sourceMap.get(src.source_id);
                    const isPartlyLegendary = meta?.reliability === 'partly_legendary';
                    return (
                      <li key={`${src.source_id}-${i}`} className="pb-2.5 border-b border-[#EFECE4] last:border-b-0">
                        <p className="leading-snug">{src.citation}</p>
                        {isPartlyLegendary && (
                          <p className="mt-1 text-xs text-[#9A3412] flex items-start gap-1.5">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                            <span>
                              Source Caution: {meta.reliability_note}
                            </span>
                          </p>
                        )}
                        {src.note && (
                          <p className="mt-1 text-xs text-[#57534E]">{src.note}</p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div>
              <h3 className="font-serif text-lg font-semibold text-[#1C1917] flex items-center gap-2 mb-3">
                <BookOpen className="w-4 h-4 text-[#1E3A8A]" aria-hidden="true" />
                {t.modernSources}
              </h3>
              {event.modern_sources.length === 0 ? (
                <p className="text-xs text-[#9A3412]">
                  No modern scholarly source verified — record restricted from public map.
                </p>
              ) : (
                <ul className="space-y-3 text-sm text-[#292524]">
                  {event.modern_sources.map((src, i) => (
                    <li key={`${src.source_id}-${i}`} className="pb-2.5 border-b border-[#EFECE4] last:border-b-0">
                      <p className="leading-snug">{src.citation}</p>
                      {src.note && (
                        <p className="mt-1 text-xs text-[#57534E]">{src.note}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Historians' Debate Section */}
          <section className="pt-5 border-t border-[#DDD7CB]">
            <h3 className="font-serif text-lg font-semibold text-[#1C1917] flex items-center gap-2 mb-2">
              <Scale className="w-4 h-4 text-[#1E3A8A]" aria-hidden="true" />
              {t.historiansDebate}
            </h3>
            <p className="text-sm leading-relaxed text-[#44403C]">{event.debate_note}</p>

            {event.historians_positions && event.historians_positions.length > 0 && (
              <div className="mt-4 divide-y divide-[#E5DFD3] bg-[#F4F1EA] border border-[#DDD7CB] px-4 py-2 rounded-sm">
                {event.historians_positions.map((pos) => (
                  <div key={pos.historian} className="py-3">
                    <div className="text-xs font-medium text-[#1C1917]">
                      {pos.historian}{' '}
                      <span className="font-normal text-[#78716C] italic">— {pos.work}</span>
                    </div>
                    <p className="text-xs text-[#44403C] mt-1 leading-relaxed">
                      {pos.position}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Editorial Audit Footer */}
          <footer className="pt-4 border-t border-[#DDD7CB] flex flex-wrap items-center justify-between gap-2 text-xs text-[#78716C] font-mono">
            <span>Reviewed by: {event.reviewer}</span>
            <span>Last updated: {event.last_updated}</span>
          </footer>
        </div>
      </article>
    </div>
  );
}
