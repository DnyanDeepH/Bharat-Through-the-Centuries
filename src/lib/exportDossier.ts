import type { HistoricalEvent, Language, SourceEntry } from '../types/archive';
import {
  CONFIDENCE_LABELS,
  formatCasualtyRange,
  getEventTypeLabel,
  getRegionLabel,
  TARGET_SCOPE_LABELS,
} from './constants';
import { buildShareableEventUrl } from './filters';
import { SOURCE_RELIABILITY_META } from './i18n';

export function formatArchivalCitation(
  event: HistoricalEvent,
  sources: SourceEntry[],
  shareUrl: string,
  lang: Language
): string {
  const sourceMap = new Map(sources.map((s) => [s.id, s]));
  const title = lang === 'hi' ? event.title_hi : event.title;
  const primaryText = event.primary_sources
    .map((src) => {
      const meta = sourceMap.get(src.source_id);
      const flag = meta ? ` [${SOURCE_RELIABILITY_META[meta.reliability].en}]` : '';
      return `${src.citation}${flag}`;
    })
    .join('; ');
  const modernText = event.modern_sources.map((src) => src.citation).join('; ');

  const parts = [
    `${title} (${event.date_display}, ${event.place}).`,
    `Bharat Through the Centuries Archive, Acc. ${event.id.toUpperCase()}.`,
    primaryText ? `Primary: ${primaryText}.` : '',
    modernText ? `Modern: ${modernText}.` : '',
    `Accessed ${new Date().toISOString().slice(0, 10)}. ${shareUrl}`,
  ].filter(Boolean);

  return parts.join(' ');
}

export function buildDossierMarkdown(
  event: HistoricalEvent,
  sources: SourceEntry[],
  currentHref: string,
  lang: Language
): string {
  const sourceMap = new Map(sources.map((s) => [s.id, s]));
  const shareUrl = buildShareableEventUrl(currentHref, event.id);
  const title = lang === 'hi' ? `${event.title_hi} (${event.title})` : event.title;
  const summary = lang === 'hi' ? event.summary_hi : event.summary;
  const forms = event.type.map((id) => getEventTypeLabel(id, lang)).join(' / ');

  const formatSourceList = (items: HistoricalEvent['primary_sources']) => {
    if (items.length === 0) return '- _None verified._';
    return items
      .map((src) => {
        const meta = sourceMap.get(src.source_id);
        const badge = meta
          ? `**[${SOURCE_RELIABILITY_META[meta.reliability][lang]}]** — ${meta.reliability_note}`
          : '';
        const caveat = meta?.caveats ? `\n  - _Caveat:_ ${meta.caveats}` : '';
        const note = src.note ? `\n  - _Note:_ ${src.note}` : '';
        return `- ${src.citation}\n  - ${badge}${caveat}${note}`;
      })
      .join('\n');
  };

  const positionsBlock =
    event.historians_positions && event.historians_positions.length > 0
      ? `\n### Historians' Positions\n${event.historians_positions
          .map((p) => `- **${p.historian}** (*${p.work}*): ${p.position}`)
          .join('\n')}\n`
      : '';

  return `# ${title}

**Accession ID:** \`${event.id.toUpperCase()}\`  
**Date:** ${event.date_display} (${event.date_uncertainty})  
**Place:** ${event.place} (${event.lat.toFixed(3)}°N, ${event.lng.toFixed(3)}°E)  
**Region:** ${getRegionLabel(event.region, lang)}  
**Target Scope:** ${TARGET_SCOPE_LABELS[event.target_scope][lang]}  
**Evidentiary Confidence:** ${CONFIDENCE_LABELS[event.confidence][lang]} (\`${event.status}\`)  
**Documented Forms:** ${forms}  
**Documented Actor / Authority:** ${event.perpetrator}  
**Affected Communities:** ${event.victims}  
**Casualty / Scale Range:** ${formatCasualtyRange(event.casualty_range.low, event.casualty_range.high)}  
**Scale Basis:** ${event.casualty_range.basis}

---

## Historical Summary

${summary}

## Primary Historical Sources

${formatSourceList(event.primary_sources)}

## Modern Scholarly Sources

${formatSourceList(event.modern_sources)}

## Historians' Debate & Context

${event.debate_note}
${positionsBlock}
---

**Citation:**  
${formatArchivalCitation(event, sources, shareUrl, lang)}

_Reviewed by: ${event.reviewer} · Last updated: ${event.last_updated}_
`;
}

export function triggerClientFileDownload(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
