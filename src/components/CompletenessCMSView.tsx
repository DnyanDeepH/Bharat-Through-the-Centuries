import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  AlertCircle,
  Download,
  ShieldAlert,
  FileCheck,
  Search,
  RotateCcw,
} from 'lucide-react';
import gapAuditRaw from '../data/gapAudit.json';
import type {
  GapAuditItem,
  HistoricalEra,
  HistoricalEvent,
  Language,
  PossibleOmission,
  SourceEntry,
} from '../types/archive';
import { CORE_EVENT_TYPES, getRegionLabel, REGIONS } from '../lib/constants';
import {
  buildCoverageMatrix,
  computeMatrixSummary,
  computeSourceYields,
  evaluateGapAudit,
  getRegionTypeSlice,
} from '../lib/completeness';
import { evaluatePublishGate } from '../lib/schema';
import { UI_STRINGS } from '../lib/i18n';

interface CompletenessCMSViewProps {
  events: HistoricalEvent[];
  eras: HistoricalEra[];
  sources: SourceEntry[];
  lang: Language;
  localChangesCount?: number;
  onResetLocalChanges?: () => void;
  onSelectEvent: (event: HistoricalEvent) => void;
  onPromoteEvent: (eventId: string) => void;
  onOpenSubmit: () => void;
}

type CmsSubTab = 'matrix' | 'sources' | 'audit' | 'cms_queue';

export function CompletenessCMSView({
  events,
  eras,
  sources,
  lang,
  localChangesCount = 0,
  onResetLocalChanges,
  onSelectEvent,
  onPromoteEvent,
  onOpenSubmit,
}: CompletenessCMSViewProps) {
  const t = UI_STRINGS[lang];
  const [subTab, setSubTab] = useState<CmsSubTab>('matrix');
  const [selectedEraId, setSelectedEraId] = useState<string>(eras[0]?.id ?? 'early-arab-ghaznavid');
  const [sourceQuery, setSourceQuery] = useState('');

  const auditItems = gapAuditRaw.audit_items as GapAuditItem[];
  const possibleOmissions = gapAuditRaw.possible_omissions as PossibleOmission[];

  const matrixCells = useMemo(() => buildCoverageMatrix(events, eras), [events, eras]);
  const summary = useMemo(
    () => computeMatrixSummary(matrixCells, events, eras),
    [matrixCells, events, eras]
  );
  const eraSlice = useMemo(
    () => getRegionTypeSlice(matrixCells, selectedEraId),
    [matrixCells, selectedEraId]
  );
  const sourceYields = useMemo(() => computeSourceYields(events, sources), [events, sources]);
  const gapResults = useMemo(() => evaluateGapAudit(events, auditItems), [events, auditItems]);

  const eventById = useMemo(() => new Map(events.map((e) => [e.id, e])), [events]);
  const nonPublishedQueue = useMemo(
    () => events.filter((e) => e.status !== 'published'),
    [events]
  );

  const verifiedGapCount = gapResults.filter((g) => g.verified).length;
  const filteredSources = useMemo(() => {
    const q = sourceQuery.trim().toLowerCase();
    if (!q) return sourceYields;
    return sourceYields.filter(
      (row) =>
        row.source.title.toLowerCase().includes(q) ||
        row.source.author.toLowerCase().includes(q) ||
        row.source.reliability_note.toLowerCase().includes(q)
    );
  }, [sourceYields, sourceQuery]);

  const handleExportAllJson = () => {
    const blob = new Blob([JSON.stringify(events, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'events.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Header & Top KPI Dashboard */}
      <section className="border-b border-[#DDD7CB] pb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-mono uppercase tracking-widest text-[#78716C]">
              Completeness Engine &amp; Editorial CMS
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-1">
              Coverage Matrix, Source Mining &amp; Gap Audit
            </h2>
            <p className="text-sm text-[#57534E] mt-1.5 max-w-3xl leading-relaxed">
              Every cell in the Era × Region × Event Type matrix is explicitly audited—either
              populated with dual-sourced records or marked “No source found” (never left blank).
              Unsourced drafts remain locked in the CMS queue and excluded from the public atlas.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {localChangesCount > 0 && onResetLocalChanges && (
              <button
                type="button"
                data-testid="reset-local-changes-btn"
                onClick={onResetLocalChanges}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#FECACA] bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#9A3412] rounded-sm transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                {t.resetLocalChanges} ({localChangesCount})
              </button>
            )}
            <button
              type="button"
              onClick={handleExportAllJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-[#DDD7CB] bg-white hover:bg-[#EFECE4] text-[#1C1917] rounded-sm transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export events.json
            </button>
            <button
              type="button"
              onClick={onOpenSubmit}
              className="px-3.5 py-2 text-xs font-medium bg-[#7C2D12] hover:bg-[#9A3412] text-[#F8F6F1] rounded-sm transition-colors whitespace-nowrap"
            >
              Add Draft Event
            </button>
          </div>
        </div>

        {/* 4-Column Archival Metric Strip */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#DDD7CB] p-4 rounded-sm">
            <div className="text-xs text-[#78716C] font-medium">Matrix Cells Filled</div>
            <div
              data-testid="matrix-completion-percent"
              className="font-mono text-2xl font-medium tabular-nums text-[#1C1917] mt-1"
            >
              {summary.completionPercent}%
            </div>
            <div className="text-xs text-[#57534E] font-mono tabular-nums mt-1">
              {summary.filledCells} filled · {summary.noSourceFoundCells} no source found (0 blank)
            </div>
          </div>

          <div className="bg-white border border-[#DDD7CB] p-4 rounded-sm">
            <div className="text-xs text-[#78716C] font-medium">Gap Audit Checkpoints</div>
            <div className="font-mono text-2xl font-medium tabular-nums text-[#14532D] mt-1">
              {verifiedGapCount} / {gapResults.length}
            </div>
            <div className="text-xs text-[#57534E] mt-1">
              Mandated milestone events verified · {possibleOmissions.length} omissions flagged
            </div>
          </div>

          <div className="bg-white border border-[#DDD7CB] p-4 rounded-sm">
            <div className="text-xs text-[#78716C] font-medium">Mined Source Corpus</div>
            <div className="font-mono text-2xl font-medium tabular-nums text-[#1C1917] mt-1">
              {sources.length} Sources
            </div>
            <div className="text-xs text-[#57534E] font-mono tabular-nums mt-1">
              {sourceYields.filter((s) => s.count > 0).length} yielding published records
            </div>
          </div>

          <div className="bg-white border border-[#DDD7CB] p-4 rounded-sm">
            <div className="text-xs text-[#78716C] font-medium">CMS Review &amp; Unverified Queue</div>
            <div
              data-testid="cms-queue-count"
              className="font-mono text-2xl font-medium tabular-nums text-[#7C2D12] mt-1"
            >
              {nonPublishedQueue.length} Pending
            </div>
            <div className="text-xs text-[#57534E] mt-1">
              Hidden from public map until dual-sourced &amp; published
            </div>
          </div>
        </div>
      </section>

      {/* Sub-Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Completeness Engine Sections"
        className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE4] border border-[#DDD7CB] rounded-sm w-fit"
      >
        {(
          [
            { id: 'matrix', label: 'Coverage Matrix (Era × Region × Type)' },
            { id: 'sources', label: `Source Mining Yields (${sources.length})` },
            { id: 'audit', label: `Gap Audit & Omissions (${possibleOmissions.length})` },
            { id: 'cms_queue', label: `CMS Review Queue (${nonPublishedQueue.length})` },
          ] as { id: CmsSubTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={subTab === tab.id}
            onClick={() => setSubTab(tab.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-xs transition-colors whitespace-nowrap ${
              subTab === tab.id
                ? 'bg-white text-[#1C1917] shadow-xs'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Interactive Coverage Matrix */}
      {subTab === 'matrix' && (
        <section className="space-y-5">
          {/* Era Progress Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {summary.byEra.map((row) => {
              const active = selectedEraId === row.eraId;
              return (
                <button
                  key={row.eraId}
                  type="button"
                  onClick={() => setSelectedEraId(row.eraId)}
                  className={`text-left p-3.5 border rounded-sm transition-colors ${
                    active
                      ? 'bg-white border-[#7C2D12]'
                      : 'bg-[#FAF8F4] border-[#DDD7CB] hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#1C1917] truncate">{row.eraName}</span>
                    <span className="font-mono tabular-nums text-[#7C2D12] shrink-0">
                      {row.percent}%
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full bg-[#EFECE4] rounded-xs overflow-hidden">
                    <div
                      className="h-full bg-[#7C2D12]"
                      style={{ width: `${Math.min(100, Math.max(row.filled > 0 ? 4 : 0, row.percent * 4))}%` }}
                    />
                  </div>
                  <div className="mt-1.5 text-[11px] font-mono tabular-nums text-[#78716C]">
                    {row.filled} / {row.total} cells filled · {row.eventCount}{' '}
                    {row.eventCount === 1 ? 'event' : 'events'}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Exhaustive Region x Event Type Matrix for Selected Era */}
          <div className="bg-white border border-[#DDD7CB] rounded-sm overflow-x-auto">
            <div className="px-4 py-3 border-b border-[#DDD7CB] bg-[#FAF8F4] flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                Matrix Slice: {eras.find((e) => e.id === selectedEraId)?.name}
              </h3>
              <span className="text-xs text-[#57534E]">
                Click filled cells to open dossier · Unfilled marked “No source found” · Scroll
                horizontally for all 13 forms →
              </span>
            </div>

            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#DDD7CB] bg-[#FAF8F4] text-[#57534E]">
                  <th className="py-2.5 px-3 font-medium sticky left-0 bg-[#FAF8F4] z-10 min-w-[160px] border-r border-[#EFECE4]">
                    Region
                  </th>
                  {CORE_EVENT_TYPES.map((et) => (
                    <th
                      key={et.id}
                      className="py-2.5 px-2.5 font-medium min-w-[105px] border-r border-[#EFECE4] last:border-r-0"
                    >
                      {et.en}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4]">
                {REGIONS.map((region) => (
                  <tr key={region.id} className="hover:bg-[#FAF8F4]/70">
                    <th
                      scope="row"
                      className="py-2.5 px-3 font-medium text-[#1C1917] sticky left-0 bg-white border-r border-[#EFECE4] whitespace-nowrap"
                    >
                      {region[lang]}
                    </th>
                    {CORE_EVENT_TYPES.map((et) => {
                      const cell = eraSlice.get(`${region.id}::${et.id}`);
                      if (cell && cell.status === 'filled') {
                        const firstEvent = eventById.get(cell.eventIds[0]);
                        return (
                          <td
                            key={et.id}
                            className="py-2 px-2.5 bg-[#7C2D12]/10 border-r border-[#EFECE4] last:border-r-0"
                          >
                            <button
                              type="button"
                              onClick={() => firstEvent && onSelectEvent(firstEvent)}
                              className="w-full text-left font-mono font-medium text-[#7C2D12] hover:underline tabular-nums"
                              title={cell.eventIds.join(', ')}
                            >
                              {cell.eventIds.length} sourced
                            </button>
                          </td>
                        );
                      }
                      return (
                        <td
                          key={et.id}
                          className="py-2 px-2.5 text-[#A8A29E] border-r border-[#EFECE4] last:border-r-0 whitespace-nowrap"
                        >
                          No source found
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Tab 2: Source Mining Yield Ledger */}
      {subTab === 'sources' && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-[#57534E]">
              Systematic inventory of primary chronicles, colonial parliamentary papers, commission
              reports, and modern scholarly studies, listing exact events yielded and reliability
              caveats.
            </p>
            <div className="relative w-full sm:w-72 shrink-0">
              <Search
                className="w-4 h-4 text-[#78716C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="source-yield-search" className="sr-only">
                Filter mined sources
              </label>
              <input
                id="source-yield-search"
                type="search"
                value={sourceQuery}
                onChange={(e) => setSourceQuery(e.target.value)}
                placeholder="Filter chronicles or historians..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-[#DDD7CB] rounded-sm text-[#1C1917]"
              />
            </div>
          </div>

          <div className="bg-white border border-[#DDD7CB] rounded-sm overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DDD7CB] bg-[#FAF8F4] text-xs font-medium text-[#57534E]">
                  <th className="py-3 px-4">Source Title &amp; Author</th>
                  <th className="py-3 px-4 whitespace-nowrap">Classification &amp; Caveats</th>
                  <th className="py-3 px-4">Events Yielded in Archive</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4]">
                {filteredSources.map((row) => (
                  <tr key={row.source.id} className="align-top hover:bg-[#FAF8F4]">
                    <td className="py-3.5 px-4 min-w-[260px]">
                      <div className="font-serif text-base font-semibold text-[#1C1917]">
                        {row.source.title}
                      </div>
                      <div className="text-xs text-[#57534E] mt-0.5">
                        {row.source.author} · <span className="font-mono">{row.source.period_or_year}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs min-w-[240px]">
                      <div
                        className={`font-medium ${
                          row.source.reliability === 'partly_legendary'
                            ? 'text-[#9A3412]'
                            : row.source.category === 'primary'
                              ? 'text-[#1C1917]'
                              : 'text-[#1E3A8A]'
                        }`}
                      >
                        {row.source.category === 'primary' ? 'Primary Source' : 'Modern Scholarship'} ·{' '}
                        {row.source.reliability.replace(/_/g, ' ')}
                      </div>
                      <p className="text-[#57534E] mt-1 leading-relaxed">
                        {row.source.reliability_note}
                      </p>
                      {row.source.caveats && (
                        <p className="text-[#9A3412] mt-1 leading-relaxed">
                          Caveat: {row.source.caveats}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-xs min-w-[220px]">
                      {row.count === 0 ? (
                        <span className="text-[#78716C]">
                          Catalogued for Phase 2 mining (0 events yet linked)
                        </span>
                      ) : (
                        <div className="space-y-1.5">
                          <div className="font-mono font-medium text-[#14532D] tabular-nums">
                            {row.count} {row.count === 1 ? 'record' : 'records'} yielded:
                          </div>
                          {row.yieldedEventIds.map((id) => {
                            const ev = eventById.get(id);
                            if (!ev) return null;
                            return (
                              <button
                                key={id}
                                type="button"
                                onClick={() => onSelectEvent(ev)}
                                className="block text-left text-[#1E3A8A] hover:underline leading-snug"
                              >
                                {ev.date_start} — {ev.title}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Tab 3: Gap Audit Checklist & Possible Omissions */}
      {subTab === 'audit' && (
        <section className="space-y-8">
          <div className="bg-white border border-[#DDD7CB] rounded-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-[#DDD7CB] bg-[#FAF8F4]">
              <h3 className="font-serif text-xl font-semibold text-[#1C1917]">
                Era-by-Era Major Event Gap Audit Checklist
              </h3>
              <p className="text-xs text-[#57534E] mt-0.5">
                Automated verification confirming all major historical benchmark events across
                medieval, early-modern, British colonial, Partition, and contemporary eras exist in
                published form.
              </p>
            </div>
            <div className="divide-y divide-[#EFECE4]">
              {gapResults.map(({ item, verified }) => (
                <div
                  key={item.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {verified ? (
                        <CheckCircle2
                          className="w-4 h-4 text-[#14532D] shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <AlertCircle
                          className="w-4 h-4 text-[#9A3412] shrink-0"
                          aria-hidden="true"
                        />
                      )}
                      <span className="font-medium text-sm text-[#1C1917]">
                        {item.expected_event_name}
                      </span>
                      <span className="text-xs font-mono text-[#78716C] tabular-nums">
                        ({item.expected_year})
                      </span>
                    </div>
                    <p className="text-xs text-[#57534E] mt-1 pl-6">{item.notes}</p>
                  </div>
                  <div className="pl-6 sm:pl-0 flex items-center gap-3 shrink-0">
                    <span
                      className={`text-xs font-mono font-medium ${
                        verified ? 'text-[#14532D]' : 'text-[#9A3412]'
                      }`}
                    >
                      {verified ? 'Present & Sourced' : 'Missing'}
                    </span>
                    {item.matched_event_ids[0] && eventById.get(item.matched_event_ids[0]) && (
                      <button
                        type="button"
                        onClick={() => onSelectEvent(eventById.get(item.matched_event_ids[0])!)}
                        className="text-xs font-medium text-[#1E3A8A] hover:underline"
                      >
                        Inspect
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Possible Omissions for Human Review */}
          <div className="bg-white border border-[#DDD7CB] rounded-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-[#DDD7CB] bg-[#FAF8F4]">
              <h3 className="font-serif text-xl font-semibold text-[#1C1917]">
                Possible Omissions Flagged for Human Scholarly Review
              </h3>
              <p className="text-xs text-[#57534E] mt-0.5">
                Transparent audit of regions and periods currently marked “No source found” in the
                sample corpus where major candidate events await dual-source editorial entry.
              </p>
            </div>
            <div className="divide-y divide-[#EFECE4]">
              {possibleOmissions.map((omit) => (
                <div key={omit.id} className="px-5 py-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-[#78716C]">
                    <span>{omit.period}</span>
                    <span aria-hidden="true">·</span>
                    <span>{getRegionLabel(omit.region, lang)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#9A3412]">Needs Review</span>
                  </div>
                  <h4 className="font-serif text-lg font-semibold text-[#1C1917] mt-1">
                    {omit.title}
                  </h4>
                  <p className="text-xs text-[#44403C] mt-1 leading-relaxed">
                    {omit.reason_flagged}
                  </p>
                  <p className="text-xs text-[#57534E] mt-1.5">
                    <span className="font-medium text-[#1C1917]">Candidate Sources: </span>
                    {omit.candidate_sources}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Tab 4: CMS Draft & Anti-Hallucination Review Queue */}
      {subTab === 'cms_queue' && (
        <section className="space-y-4">
          <div className="bg-[#FAF8F4] border border-[#DDD7CB] p-4 rounded-sm flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-[#7C2D12] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-xs text-[#44403C] leading-relaxed">
              <strong className="text-[#1C1917]">Anti-Hallucination Publishing Gate:</strong>{' '}
              Records submitted without both a primary source and a modern scholarly citation are
              automatically locked to <code className="font-mono">status: "unverified"</code> and
              cannot be promoted to the public map. Fully sourced drafts can be reviewed and
              promoted below, updating the live atlas and coverage matrix immediately.
            </div>
          </div>

          {nonPublishedQueue.length === 0 ? (
            <div className="bg-white border border-[#DDD7CB] p-8 text-center text-sm text-[#57534E] rounded-sm">
              No pending draft or unverified records in queue.
            </div>
          ) : (
            <div className="space-y-4">
              {nonPublishedQueue.map((ev) => {
                const gate = evaluatePublishGate(ev);
                return (
                  <article
                    key={ev.id}
                    className="bg-white border border-[#DDD7CB] p-5 rounded-sm flex flex-col md:flex-row md:items-start justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="text-xs font-mono text-[#78716C] flex flex-wrap items-center gap-2">
                        <span
                          className={
                            ev.status === 'unverified'
                              ? 'text-[#9A3412] font-semibold'
                              : 'text-[#1E3A8A] font-semibold'
                          }
                        >
                          STATUS: {ev.status.toUpperCase()}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{ev.date_display}</span>
                        <span aria-hidden="true">·</span>
                        <span>{ev.place}</span>
                      </div>
                      <h4 className="font-serif text-xl font-semibold text-[#1C1917]">
                        {ev.title}
                      </h4>
                      <p className="text-xs text-[#44403C] max-w-2xl leading-relaxed">
                        {ev.summary}
                      </p>

                      {!gate.allowed ? (
                        <ul className="mt-2 space-y-1 text-xs text-[#9A3412]">
                          {gate.reasons.map((r) => (
                            <li key={r}>• Blocked from publishing: {r}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-2 text-xs text-[#14532D] font-medium flex items-center gap-1.5">
                          <FileCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          Passes dual-source Anti-Hallucination check ({ev.primary_sources.length}{' '}
                          primary, {ev.modern_sources.length} modern). Ready to publish.
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSelectEvent(ev)}
                        className="px-3 py-1.5 text-xs font-medium border border-[#DDD7CB] bg-white hover:bg-[#EFECE4] text-[#1C1917] rounded-sm"
                      >
                        Inspect Draft
                      </button>
                      <button
                        type="button"
                        disabled={!gate.allowed}
                        onClick={() => onPromoteEvent(ev.id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-sm transition-colors ${
                          gate.allowed
                            ? 'bg-[#14532D] text-white hover:bg-[#166534]'
                            : 'bg-[#EFECE4] text-[#A8A29E] cursor-not-allowed'
                        }`}
                      >
                        Publish to Atlas
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
