import { useEffect, useState } from 'react';
import {
  X,
  Link2,
  Check,
  AlertTriangle,
  BookOpen,
  Scale,
  Landmark,
  Quote,
  Download,
  FileCode2,
} from 'lucide-react';
import type { HistoricalEvent, Language, SourceEntry, SourceReliability } from '../types/archive';
import {
  CONFIDENCE_LABELS,
  formatCasualtyRange,
  getEventTypeLabel,
  getRegionLabel,
  TARGET_SCOPE_LABELS,
} from '../lib/constants';
import { buildShareableEventUrl } from '../lib/filters';
import { getPlateForEra } from '../lib/visualPlates';
import { getRelatedHeritageSitesForEvent } from '../lib/templeHeritage';
import {
  buildDossierMarkdown,
  formatArchivalCitation,
  triggerClientFileDownload,
} from '../lib/exportDossier';
import { SOURCE_RELIABILITY_META, UI_STRINGS } from '../lib/i18n';
import { MiniatureFolioPlate } from './ArchivalIllustrations';
import { TempleHeritageCard } from './TempleHeritageCard';

interface EventDetailModalProps {
  event: HistoricalEvent | null;
  sources: SourceEntry[];
  lang: Language;
  onClose: () => void;
  onInspectHeritageSite?: (siteId: string) => void;
}

function getReliabilityToneClass(reliability: SourceReliability): string {
  const tone = SOURCE_RELIABILITY_META[reliability].tone;
  switch (tone) {
    case 'caution':
      return 'text-[#9A3412] bg-[#FEF2F2] border-[#FECACA]';
    case 'archival':
    case 'commission':
      return 'text-[#1E3A8A] bg-[#EFF6FF] border-[#BFDBFE]';
    case 'epigraphic':
      return 'text-[#14532D] bg-[#F0FDF4] border-[#BBF7D0]';
    case 'rights':
      return 'text-[#7C2D12] bg-[#FFF7ED] border-[#FED7AA]';
    case 'scholarly':
      return 'text-[#1E3A8A] bg-[#F4F1EA] border-[#DDD7CB]';
    case 'verified':
    default:
      return 'text-[#44403C] bg-[#F4F1EA] border-[#DDD7CB]';
  }
}

export function EventDetailModal({
  event,
  sources,
  lang,
  onClose,
  onInspectHeritageSite,
}: EventDetailModalProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCitation, setCopiedCitation] = useState(false);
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
  const eraPlate = getPlateForEra(event.era);

  const handleCopyShareUrl = async () => {
    const shareUrl = buildShareableEventUrl(window.location.href, event.id);
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // Clipboard fallback in restricted iframe
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyCitation = async () => {
    const shareUrl = buildShareableEventUrl(window.location.href, event.id);
    const citationText = formatArchivalCitation(event, sources, shareUrl, lang);
    try {
      await navigator.clipboard.writeText(citationText);
    } catch {
      // Clipboard fallback in restricted iframe
    }
    setCopiedCitation(true);
    window.setTimeout(() => setCopiedCitation(false), 2200);
  };

  const handleDownloadMarkdown = () => {
    const md = buildDossierMarkdown(event, sources, window.location.href, lang);
    triggerClientFileDownload(md, `${event.id}-dossier.md`, 'text/markdown;charset=utf-8');
  };

  const handleDownloadJson = () => {
    triggerClientFileDownload(
      JSON.stringify(event, null, 2),
      `${event.id}.json`,
      'application/json;charset=utf-8'
    );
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
        <div className="sticky top-0 z-10 bg-[#FBF9F5] border-b border-[#DDD7CB] px-5 sm:px-7 py-4 space-y-3">
          <div className="flex items-start justify-between gap-4">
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

            <button
              type="button"
              onClick={onClose}
              aria-label={t.closeLabel}
              className="p-2 text-[#57534E] hover:text-[#1C1917] hover:bg-[#EFECE4] rounded-sm transition-colors shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Scholarly Utility Row: Copy Citation, Copy Link, Download .md, Download JSON */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="copy-citation-btn"
              onClick={handleCopyCitation}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] font-medium border border-[#DDD7CB] bg-white hover:bg-[#EFECE4] text-[#1C1917] rounded-xs transition-colors whitespace-nowrap"
            >
              {copiedCitation ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#14532D]" aria-hidden="true" />
                  {t.citationCopied}
                </>
              ) : (
                <>
                  <Quote className="w-3.5 h-3.5 text-[#7C2D12]" aria-hidden="true" />
                  {t.copyCitation}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleCopyShareUrl}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] font-medium border border-[#DDD7CB] bg-white hover:bg-[#EFECE4] text-[#1C1917] rounded-xs transition-colors whitespace-nowrap"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#14532D]" aria-hidden="true" />
                  {t.linkCopied}
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5 text-[#57534E]" aria-hidden="true" />
                  {t.copyLink}
                </>
              )}
            </button>

            <button
              type="button"
              data-testid="download-dossier-md-btn"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] font-medium border border-[#DDD7CB] bg-white hover:bg-[#EFECE4] text-[#1C1917] rounded-xs transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#1E3A8A]" aria-hidden="true" />
              {t.downloadMd}
            </button>

            <button
              type="button"
              data-testid="download-dossier-json-btn"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11.5px] font-medium border border-[#DDD7CB] bg-white hover:bg-[#EFECE4] text-[#1C1917] rounded-xs transition-colors whitespace-nowrap"
            >
              <FileCode2 className="w-3.5 h-3.5 text-[#57534E]" aria-hidden="true" />
              {t.downloadJson}
            </button>
          </div>
        </div>

        <div className="px-5 sm:px-7 py-6 space-y-7">
          {/* Bespoke Era Miniature Folio Plate */}
          <MiniatureFolioPlate
            plate={eraPlate}
            lang={lang}
            aspectClass="aspect-[16/9]"
          />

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
                {t.victimsLabel}
              </dt>
              <dd className="mt-1 text-[#292524]">{event.victims}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#78716C] uppercase tracking-wider font-medium">
                {t.locationCoordsLabel}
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
                {t.dateUncertaintyLabel}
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
                  {t.scaleBasisLabel} {event.casualty_range.basis}
                </p>
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-[#78716C] uppercase tracking-wider font-medium">
                {t.documentedFormsLabel}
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
              {t.historicalSummary}
            </h3>
            <p className="text-[15px] leading-relaxed text-[#292524] max-w-prose">
              {lang === 'hi' ? event.summary_hi : event.summary}
            </p>
          </section>

          {/* Primary & Modern Scholarly Sources with Inline Reliability Flags */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-[#DDD7CB]">
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#1C1917] flex items-center gap-2 mb-3">
                <BookOpen className="w-4 h-4 text-[#7C2D12]" aria-hidden="true" />
                {t.primarySources}
              </h3>
              {event.primary_sources.length === 0 ? (
                <p className="text-xs text-[#9A3412]">{t.noPrimaryWarning}</p>
              ) : (
                <ul className="space-y-3 text-sm text-[#292524]">
                  {event.primary_sources.map((src, i) => {
                    const meta = sourceMap.get(src.source_id);
                    const reliabilityMeta = meta
                      ? SOURCE_RELIABILITY_META[meta.reliability]
                      : null;
                    const isCaution = meta?.reliability === 'partly_legendary';
                    return (
                      <li
                        key={`${src.source_id}-${i}`}
                        data-testid="primary-source-item"
                        className="pb-3 border-b border-[#EFECE4] last:border-b-0"
                      >
                        <p className="leading-snug">{src.citation}</p>
                        {meta && reliabilityMeta && (
                          <div className="mt-1.5 space-y-1">
                            <span
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[10.5px] font-mono font-medium border rounded-xs ${getReliabilityToneClass(meta.reliability)}`}
                            >
                              {isCaution && (
                                <AlertTriangle className="w-3 h-3 shrink-0" aria-hidden="true" />
                              )}
                              {reliabilityMeta[lang]}
                            </span>
                            <p
                              className={`text-xs leading-relaxed ${
                                isCaution ? 'text-[#9A3412]' : 'text-[#57534E]'
                              }`}
                            >
                              {isCaution ? `${t.sourceCautionPrefix} ` : ''}
                              {meta.reliability_note}
                            </p>
                            {meta.caveats && (
                              <p className="text-[11.5px] text-[#78350F] leading-relaxed">
                                <span className="font-medium">{t.sourceCaveatPrefix}</span>{' '}
                                {meta.caveats}
                              </p>
                            )}
                          </div>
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
                <p className="text-xs text-[#9A3412]">{t.noModernWarning}</p>
              ) : (
                <ul className="space-y-3 text-sm text-[#292524]">
                  {event.modern_sources.map((src, i) => {
                    const meta = sourceMap.get(src.source_id);
                    const reliabilityMeta = meta
                      ? SOURCE_RELIABILITY_META[meta.reliability]
                      : null;
                    return (
                      <li
                        key={`${src.source_id}-${i}`}
                        className="pb-3 border-b border-[#EFECE4] last:border-b-0"
                      >
                        <p className="leading-snug">{src.citation}</p>
                        {meta && reliabilityMeta && (
                          <div className="mt-1.5 space-y-1">
                            <span
                              className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[10.5px] font-mono font-medium border rounded-xs ${getReliabilityToneClass(meta.reliability)}`}
                            >
                              {reliabilityMeta[lang]}
                            </span>
                            <p className="text-xs text-[#57534E] leading-relaxed">
                              {meta.reliability_note}
                            </p>
                          </div>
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

          {/* Related Temple Heritage & Architectural Context */}
          {(() => {
            const relatedSites = getRelatedHeritageSitesForEvent(event.id);
            if (relatedSites.length === 0) return null;
            return (
              <section
                data-testid="dossier-related-heritage"
                className="pt-5 border-t border-[#DDD7CB] space-y-3"
              >
                <h3 className="font-serif text-lg font-semibold text-[#1C1917] flex items-center gap-2">
                  <Landmark className="w-4 h-4 text-[#7C2D12]" aria-hidden="true" />
                  {t.relatedHeritageHeading}
                </h3>
                <div className="space-y-3">
                  {relatedSites.map((site) => (
                    <TempleHeritageCard
                      key={site.id}
                      site={site}
                      events={[event]}
                      lang={lang}
                      variant="compact"
                      onInspectMonograph={
                        onInspectHeritageSite
                          ? (s) => {
                              onClose();
                              onInspectHeritageSite(s.id);
                            }
                          : undefined
                      }
                    />
                  ))}
                </div>
              </section>
            );
          })()}

          {/* Editorial Audit Footer */}
          <footer className="pt-4 border-t border-[#DDD7CB] flex flex-wrap items-center justify-between gap-2 text-xs text-[#78716C] font-mono">
            <span>
              {t.reviewedByLabel} {event.reviewer}
            </span>
            <span>
              {t.lastUpdatedLabel} {event.last_updated}
            </span>
          </footer>
        </div>
      </article>
    </div>
  );
}
