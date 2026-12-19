import { useState, type FormEvent } from 'react';
import { X, ShieldCheck, AlertTriangle, Copy, Check } from 'lucide-react';
import type {
  ConfidenceLevel,
  EventTypeId,
  HistoricalEra,
  HistoricalEvent,
  Language,
  PerpetratorCategory,
  RegionId,
  SourceEntry,
  TargetScope,
} from '../types/archive';
import {
  ALL_EVENT_TYPES,
  PERPETRATOR_CATEGORIES,
  REGIONS,
} from '../lib/constants';
import { evaluatePublishGate, validateEventRecord } from '../lib/schema';
import { UI_STRINGS } from '../lib/i18n';

interface SubmitEventModalProps {
  open: boolean;
  eras: HistoricalEra[];
  sources: SourceEntry[];
  lang: Language;
  onClose: () => void;
  onSubmitEvent: (event: HistoricalEvent) => void;
}

export function SubmitEventModal({
  open,
  eras,
  sources,
  lang,
  onClose,
  onSubmitEvent,
}: SubmitEventModalProps) {
  const t = UI_STRINGS[lang];
  const [title, setTitle] = useState('');
  const [dateStart, setDateStart] = useState('1568');
  const [dateEnd, setDateEnd] = useState('1568');
  const [dateUncertainty, setDateUncertainty] = useState('Documented in contemporary chronicle');
  const [place, setPlace] = useState('');
  const [lat, setLat] = useState('25.31');
  const [lng, setLng] = useState('83.01');
  const [era, setEra] = useState(eras[0]?.id ?? 'early-arab-ghaznavid');
  const [region, setRegion] = useState<RegionId>('gangetic_plain');
  const [eventType, setEventType] = useState<EventTypeId>('temple_destruction');
  const [targetScope, setTargetScope] = useState<TargetScope>('Hindus specifically targeted');
  const [perpetrator, setPerpetrator] = useState('');
  const [perpetratorCategory, setPerpetratorCategory] =
    useState<PerpetratorCategory>('sultanate');
  const [victims, setVictims] = useState('');
  const [casualtyLow, setCasualtyLow] = useState('0');
  const [casualtyHigh, setCasualtyHigh] = useState('100');
  const [casualtyBasis, setCasualtyBasis] = useState('');
  const [summary, setSummary] = useState('');
  const [confidence, setConfidence] = useState<ConfidenceLevel>('disputed');
  const [primarySourceId, setPrimarySourceId] = useState('');
  const [primaryCitation, setPrimaryCitation] = useState('');
  const [modernSourceId, setModernSourceId] = useState('');
  const [modernCitation, setModernCitation] = useState('');
  const [debateNote, setDebateNote] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const [submittedRecord, setSubmittedRecord] = useState<HistoricalEvent | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);

  if (!open) return null;

  const primaryOptions = sources.filter((s) => s.category === 'primary');
  const modernOptions = sources.filter((s) => s.category === 'modern');

  const handleResetAndClose = () => {
    setErrors([]);
    setSubmittedRecord(null);
    onClose();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validationErrors: string[] = [];

    if (title.trim().length < 5) validationErrors.push('Event title must be at least 5 characters.');
    if (place.trim().length < 2) validationErrors.push('Location / place name is required.');
    if (perpetrator.trim().length < 5)
      validationErrors.push('Specify a concrete historical ruler, army, institution, or mob.');
    if (victims.trim().length < 5) validationErrors.push('Describe affected victims concisely.');
    if (casualtyBasis.trim().length < 10)
      validationErrors.push('Provide an explicit documentary basis for the casualty range.');
    if (summary.trim().length < 25)
      validationErrors.push('Summary must be at least 25 characters of factual prose.');

    const lowNum = Number(casualtyLow);
    const highNum = Number(casualtyHigh);
    if (Number.isNaN(lowNum) || Number.isNaN(highNum) || lowNum < 0 || highNum < lowNum) {
      validationErrors.push('Casualty range must be valid non-negative integers with low ≤ high.');
    }

    const startNum = Number(dateStart);
    const endNum = Number(dateEnd);
    if (Number.isNaN(startNum) || Number.isNaN(endNum) || startNum < 600 || endNum < startNum) {
      validationErrors.push('Enter valid years (600–2025) with start year ≤ end year.');
    }

    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      return;
    }

    const slugBase = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32);
    const id = `${slugBase || 'submitted-record'}-${startNum}`;

    const primarySources =
      primarySourceId && primaryCitation.trim().length >= 5
        ? [{ source_id: primarySourceId, citation: primaryCitation.trim() }]
        : [];
    const modernSources =
      modernSourceId && modernCitation.trim().length >= 5
        ? [{ source_id: modernSourceId, citation: modernCitation.trim() }]
        : [];

    const candidate: HistoricalEvent = {
      id,
      title: title.trim(),
      title_hi: title.trim(),
      date_start: startNum,
      date_end: endNum,
      date_display: startNum === endNum ? `${startNum} CE` : `${startNum}–${endNum} CE`,
      date_uncertainty: dateUncertainty.trim() || 'Pending editorial date audit',
      place: place.trim(),
      lat: Number(lat) || 25.0,
      lng: Number(lng) || 78.0,
      era,
      region,
      type: [eventType],
      target_scope: targetScope,
      perpetrator: perpetrator.trim(),
      perpetrator_category: perpetratorCategory,
      victims: victims.trim(),
      casualty_range: {
        low: lowNum,
        high: highNum,
        basis: casualtyBasis.trim(),
      },
      summary: summary.trim(),
      summary_hi: summary.trim(),
      confidence,
      primary_sources: primarySources,
      modern_sources: modernSources,
      debate_note: debateNote.trim() || 'Pending historiographical debate review.',
      status: 'draft',
      reviewer: 'Community Submission — Pending Editorial Review',
      last_updated: new Date().toISOString().slice(0, 10),
    };

    const gate = evaluatePublishGate(candidate);
    candidate.status = gate.allowed ? 'draft' : 'unverified';

    const zodResult = validateEventRecord(candidate);
    if (!zodResult.success) {
      setErrors(zodResult.error.issues.map((iss) => `${iss.path.join('.')}: ${iss.message}`));
      return;
    }

    setErrors([]);
    onSubmitEvent(candidate);
    setSubmittedRecord(candidate);
  };

  const handleCopyJson = async () => {
    if (!submittedRecord) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(submittedRecord, null, 2));
    } catch {
      // Fallback
    }
    setCopiedJson(true);
    window.setTimeout(() => setCopiedJson(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="submit-event-title"
      className="fixed inset-0 z-50 bg-[#1C1917]/55 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleResetAndClose();
      }}
    >
      <div className="bg-[#FBF9F5] border border-[#DDD7CB] w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-sm shadow-xl">
        <div className="sticky top-0 z-10 bg-[#FBF9F5] border-b border-[#DDD7CB] px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#78716C]">
              {t.submitModalEyebrow}
            </p>
            <h2 id="submit-event-title" className="font-serif text-2xl font-semibold text-[#1C1917]">
              {t.submitModalTitle}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleResetAndClose}
            aria-label={t.closeLabel}
            className="p-2 text-[#57534E] hover:text-[#1C1917] hover:bg-[#EFECE4] rounded-sm"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {submittedRecord ? (
            <div className="space-y-5">
              <div
                className={`p-4 border rounded-sm flex items-start gap-3 ${
                  submittedRecord.status === 'unverified'
                    ? 'bg-[#FEF2F2] border-[#FECACA] text-[#7F1D1D]'
                    : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#14532D]'
                }`}
              >
                {submittedRecord.status === 'unverified' ? (
                  <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div className="text-sm">
                  <p className="font-semibold">
                    {submittedRecord.status === 'unverified'
                      ? 'Saved to CMS Queue as Unverified (Hidden from Public Atlas)'
                      : 'Validated & Saved to CMS Review Queue as Draft'}
                  </p>
                  <p className="text-xs mt-1 leading-relaxed">
                    {submittedRecord.status === 'unverified'
                      ? 'Because this submission lacks both a primary source and a modern scholarly citation, the Anti-Hallucination Gate automatically marked it "unverified" and excluded it from the public map.'
                      : 'This record satisfies the dual-source schema and is ready for editorial promotion inside the Completeness & CMS tab.'}{' '}
                    <span className="font-medium">{t.localDraftSavedHint}</span>
                  </p>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-mono text-[#57534E]">
                    Validated events.json Contribution Snippet
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E3A8A] hover:underline"
                  >
                    {copiedJson ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        Copied JSON
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Copy JSON
                      </>
                    )}
                  </button>
                </div>
                <pre className="bg-white border border-[#DDD7CB] p-3 text-[11px] font-mono text-[#292524] overflow-x-auto max-h-56 rounded-sm">
                  {JSON.stringify(submittedRecord, null, 2)}
                </pre>
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="px-4 py-2 text-xs font-medium bg-[#1C1917] text-white hover:bg-[#7C2D12] rounded-sm"
                >
                  {t.doneBtn}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 text-sm" noValidate>
              {errors.length > 0 && (
                <div
                  role="alert"
                  className="p-3.5 bg-[#FEF2F2] border border-[#FECACA] text-[#7F1D1D] text-xs rounded-sm space-y-1"
                >
                  <div className="font-semibold">Please resolve the following validation issues:</div>
                  <ul className="list-disc pl-4 space-y-0.5">
                    {errors.map((err) => (
                      <li key={err}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="sub-title" className="block text-xs font-medium text-[#44403C] mb-1">
                    Event Title *
                  </label>
                  <input
                    id="sub-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Sack of Puri Jagannath Temple (1568)"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DDD7CB] rounded-sm"
                  />
                </div>

                <div>
                  <label htmlFor="sub-start" className="block text-xs font-medium text-[#44403C] mb-1">
                    Start Year (CE) *
                  </label>
                  <input
                    id="sub-start"
                    type="number"
                    value={dateStart}
                    onChange={(e) => setDateStart(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#DDD7CB] rounded-sm"
                  />
                </div>

                <div>
                  <label htmlFor="sub-end" className="block text-xs font-medium text-[#44403C] mb-1">
                    End Year (CE) *
                  </label>
                  <input
                    id="sub-end"
                    type="number"
                    value={dateEnd}
                    onChange={(e) => setDateEnd(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#DDD7CB] rounded-sm"
                  />
                </div>

                <div>
                  <label htmlFor="sub-place" className="block text-xs font-medium text-[#44403C] mb-1">
                    Place / Historic Site *
                  </label>
                  <input
                    id="sub-place"
                    type="text"
                    value={place}
                    onChange={(e) => setPlace(e.target.value)}
                    placeholder="e.g., Puri, Odisha"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DDD7CB] rounded-sm"
                  />
                </div>

                <div>
                  <label htmlFor="sub-uncertainty" className="block text-xs font-medium text-[#44403C] mb-1">
                    Date Uncertainty Note
                  </label>
                  <input
                    id="sub-uncertainty"
                    type="text"
                    value={dateUncertainty}
                    onChange={(e) => setDateUncertainty(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DDD7CB] rounded-sm"
                  />
                </div>

                <div>
                  <label htmlFor="sub-lat" className="block text-xs font-medium text-[#44403C] mb-1">
                    Latitude (5°–40°N)
                  </label>
                  <input
                    id="sub-lat"
                    type="number"
                    step="0.01"
                    value={lat}
                    onChange={(e) => setLat(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#DDD7CB] rounded-sm"
                  />
                </div>

                <div>
                  <label htmlFor="sub-lng" className="block text-xs font-medium text-[#44403C] mb-1">
                    Longitude (60°–100°E)
                  </label>
                  <input
                    id="sub-lng"
                    type="number"
                    step="0.01"
                    value={lng}
                    onChange={(e) => setLng(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#DDD7CB] rounded-sm"
                  />
                </div>

                <div>
                  <label htmlFor="sub-era" className="block text-xs font-medium text-[#44403C] mb-1">
                    Historical Era
                  </label>
                  <select
                    id="sub-era"
                    value={era}
                    onChange={(e) => setEra(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DDD7CB] rounded-sm"
                  >
                    {eras.map((er) => (
                      <option key={er.id} value={er.id}>
                        {er.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="sub-region" className="block text-xs font-medium text-[#44403C] mb-1">
                    Region
                  </label>
                  <select
                    id="sub-region"
                    value={region}
                    onChange={(e) => setRegion(e.target.value as RegionId)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DDD7CB] rounded-sm"
                  >
                    {REGIONS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.en}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="sub-type" className="block text-xs font-medium text-[#44403C] mb-1">
                    Primary Event Form
                  </label>
                  <select
                    id="sub-type"
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value as EventTypeId)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DDD7CB] rounded-sm"
                  >
                    {ALL_EVENT_TYPES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.en}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="sub-scope" className="block text-xs font-medium text-[#44403C] mb-1">
                    Target Scope Tag
                  </label>
                  <select
                    id="sub-scope"
                    value={targetScope}
                    onChange={(e) => setTargetScope(e.target.value as TargetScope)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DDD7CB] rounded-sm"
                  >
                    <option value="Hindus specifically targeted">Hindus specifically targeted</option>
                    <option value="Indians broadly (Hindus among victims)">
                      Indians broadly (Hindus among victims)
                    </option>
                    <option value="Contextual historical record">Contextual historical record</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="sub-perp" className="block text-xs font-medium text-[#44403C] mb-1">
                    Specific Actor (Ruler/Army/Institution/Mob) *
                  </label>
                  <input
                    id="sub-perp"
                    type="text"
                    value={perpetrator}
                    onChange={(e) => setPerpetrator(e.target.value)}
                    placeholder="Never generalize a modern community"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DDD7CB] rounded-sm"
                  />
                </div>

                <div>
                  <label htmlFor="sub-perp-cat" className="block text-xs font-medium text-[#44403C] mb-1">
                    Actor Category
                  </label>
                  <select
                    id="sub-perp-cat"
                    value={perpetratorCategory}
                    onChange={(e) =>
                      setPerpetratorCategory(e.target.value as PerpetratorCategory)
                    }
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DDD7CB] rounded-sm"
                  >
                    {PERPETRATOR_CATEGORIES.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.en}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="sub-victims" className="block text-xs font-medium text-[#44403C] mb-1">
                    Victims / Affected Population *
                  </label>
                  <input
                    id="sub-victims"
                    type="text"
                    value={victims}
                    onChange={(e) => setVictims(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DDD7CB] rounded-sm"
                  />
                </div>

                <div>
                  <label htmlFor="sub-low" className="block text-xs font-medium text-[#44403C] mb-1">
                    Casualty Low Estimate
                  </label>
                  <input
                    id="sub-low"
                    type="number"
                    min={0}
                    value={casualtyLow}
                    onChange={(e) => setCasualtyLow(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#DDD7CB] rounded-sm"
                  />
                </div>

                <div>
                  <label htmlFor="sub-high" className="block text-xs font-medium text-[#44403C] mb-1">
                    Casualty High Estimate
                  </label>
                  <input
                    id="sub-high"
                    type="number"
                    min={0}
                    value={casualtyHigh}
                    onChange={(e) => setCasualtyHigh(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-[#DDD7CB] rounded-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="sub-basis" className="block text-xs font-medium text-[#44403C] mb-1">
                    Documentary Basis for Scale Range *
                  </label>
                  <input
                    id="sub-basis"
                    type="text"
                    value={casualtyBasis}
                    onChange={(e) => setCasualtyBasis(e.target.value)}
                    placeholder="Explain primary chronicle vs modern demographic estimates"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DDD7CB] rounded-sm"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="sub-summary" className="block text-xs font-medium text-[#44403C] mb-1">
                    Sober Historical Summary *
                  </label>
                  <textarea
                    id="sub-summary"
                    rows={3}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DDD7CB] rounded-sm"
                  />
                </div>

                {/* Source Inputs (Optional on submit, but required to pass Anti-Hallucination Gate) */}
                <div className="sm:col-span-2 pt-3 border-t border-[#DDD7CB]">
                  <p className="text-xs font-medium text-[#7C2D12] mb-2">
                    Dual-Source Citations (Leave blank to test Anti-Hallucination “Unverified” lock)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="sub-psrc" className="block text-xs text-[#57534E] mb-1">
                        Primary Source
                      </label>
                      <select
                        id="sub-psrc"
                        value={primarySourceId}
                        onChange={(e) => setPrimarySourceId(e.target.value)}
                        className="w-full px-2.5 py-2 text-xs bg-white border border-[#DDD7CB] rounded-sm"
                      >
                        <option value="">None (Locks as Unverified)</option>
                        {primaryOptions.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="sub-pcite" className="block text-xs text-[#57534E] mb-1">
                        Primary Page / Folio Citation
                      </label>
                      <input
                        id="sub-pcite"
                        type="text"
                        value={primaryCitation}
                        onChange={(e) => setPrimaryCitation(e.target.value)}
                        placeholder="Book, folio, or dispatch reference"
                        className="w-full px-2.5 py-2 text-xs bg-white border border-[#DDD7CB] rounded-sm"
                      />
                    </div>
                    <div>
                      <label htmlFor="sub-msrc" className="block text-xs text-[#57534E] mb-1">
                        Modern Scholarly Source
                      </label>
                      <select
                        id="sub-msrc"
                        value={modernSourceId}
                        onChange={(e) => setModernSourceId(e.target.value)}
                        className="w-full px-2.5 py-2 text-xs bg-white border border-[#DDD7CB] rounded-sm"
                      >
                        <option value="">None (Locks as Unverified)</option>
                        {modernOptions.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="sub-mcite" className="block text-xs text-[#57534E] mb-1">
                        Modern Work Citation
                      </label>
                      <input
                        id="sub-mcite"
                        type="text"
                        value={modernCitation}
                        onChange={(e) => setModernCitation(e.target.value)}
                        placeholder="Author, title, year, page numbers"
                        className="w-full px-2.5 py-2 text-xs bg-white border border-[#DDD7CB] rounded-sm"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label htmlFor="sub-conf" className="block text-xs font-medium text-[#44403C] mb-1">
                    Confidence Tag
                  </label>
                  <select
                    id="sub-conf"
                    value={confidence}
                    onChange={(e) => setConfidence(e.target.value as ConfidenceLevel)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DDD7CB] rounded-sm"
                  >
                    <option value="well-documented">Well-documented</option>
                    <option value="disputed">Disputed</option>
                    <option value="traditional account">Traditional account</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="sub-debate" className="block text-xs font-medium text-[#44403C] mb-1">
                    Historiographical Debate Note
                  </label>
                  <input
                    id="sub-debate"
                    type="text"
                    value={debateNote}
                    onChange={(e) => setDebateNote(e.target.value)}
                    placeholder="Summary of scholarly consensus or contention"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#DDD7CB] rounded-sm"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-[#DDD7CB] flex flex-wrap items-center justify-between gap-3">
                <span className="text-[11px] text-[#78716C]">{t.localDraftSavedHint}</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleResetAndClose}
                    className="px-4 py-2 text-xs font-medium border border-[#DDD7CB] bg-white hover:bg-[#EFECE4] text-[#1C1917] rounded-sm"
                  >
                    {t.cancelBtn}
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium bg-[#7C2D12] hover:bg-[#9A3412] text-white rounded-sm"
                  >
                    {t.submitBtn}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
