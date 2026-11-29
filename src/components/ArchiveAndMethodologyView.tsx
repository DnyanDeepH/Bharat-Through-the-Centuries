import { useState } from 'react';
import memorialData from '../data/memorialAndErrata.json';
import type { SourceEntry } from '../types/archive';

interface ArchiveAndMethodologyViewProps {
  sources: SourceEntry[];
}

type ArchiveTab = 'methodology' | 'memorial' | 'bibliography' | 'errata' | 'contribute';

export function ArchiveAndMethodologyView({ sources }: ArchiveAndMethodologyViewProps) {
  const [tab, setTab] = useState<ArchiveTab>('methodology');

  const primarySources = sources.filter((s) => s.category === 'primary');
  const modernSources = sources.filter((s) => s.category === 'modern');

  return (
    <div className="space-y-8">
      <div className="border-b border-[#DDD7CB] pb-5">
        <p className="text-xs font-mono uppercase tracking-widest text-[#78716C]">
          Institutional Standards &amp; Archival Documentation
        </p>
        <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[#1C1917] mt-1">
          Methodology, Memorial Testimony, Bibliography &amp; Contribution Guide
        </h2>
      </div>

      <div
        role="tablist"
        aria-label="Archive and Methodology Sections"
        className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE4] border border-[#DDD7CB] rounded-sm w-fit"
      >
        {(
          [
            { id: 'methodology', label: 'Methodology & Rules' },
            { id: 'memorial', label: 'Memorial & Testimony' },
            { id: 'bibliography', label: 'Source Library & Bibliography' },
            { id: 'errata', label: `Errata Log (${memorialData.errata.length})` },
            { id: 'contribute', label: 'Contribution Guide & Architecture' },
          ] as { id: ArchiveTab; label: string }[]
        ).map((item) => (
          <button
            key={item.id}
            role="tab"
            type="button"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-xs transition-colors whitespace-nowrap ${
              tab === item.id
                ? 'bg-white text-[#1C1917] shadow-xs'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Methodology & Anti-Hallucination Protocol */}
      {tab === 'methodology' && (
        <article className="bg-white border border-[#DDD7CB] p-6 sm:p-8 rounded-sm space-y-6 max-w-4xl">
          <div>
            <h3 className="font-serif text-2xl font-semibold text-[#1C1917]">
              Evidentiary Standards &amp; Anti-Hallucination Protocol
            </h3>
            <p className="text-[15px] text-[#44403C] mt-2 leading-relaxed">
              This archive is governed by strict historical verification rules designed to prevent
              fabrication, anachronism, inflated single-number casualty claims, and communal
              generalization.
            </p>
          </div>

          <ol className="space-y-4 text-sm text-[#292524] leading-relaxed list-decimal pl-5">
            <li>
              <strong className="text-[#1C1917]">Dual-Source Verification Gate:</strong> No event
              may be published to the public atlas without at least one primary historical source
              (contemporary chronicle, inscription, parliamentary paper, or official commission) AND
              at least one peer-reviewed or recognized modern scholarly study. Unsourced records are
              automatically locked as <code className="font-mono text-xs">unverified</code>.
            </li>
            <li>
              <strong className="text-[#1C1917]">Casualty Ranges with Documentary Basis:</strong>{' '}
              Pre-modern chronicles frequently use hyperbolic round numbers (e.g., “50,000” or
              “100,000”). Every event records a conservative low-to-high range alongside an explicit
              basis note explaining how primary figures and modern demographic revisions diverge.
            </li>
            <li>
              <strong className="text-[#1C1917]">Source Reliability &amp; Legendary Flags:</strong>{' '}
              Retrospective or literary chronicles—most notably Ali Kufi’s <em>Chach Nama</em>{' '}
              (1216 CE) and Ferishta’s 17th-century compilation—are explicitly flagged as{' '}
              <code className="font-mono text-xs">partly_legendary</code> and cross-checked against
              earlier contemporaries such as Al-Baladhuri and Al-Biruni.
            </li>
            <li>
              <strong className="text-[#1C1917]">Analytical Target Scope Tagging:</strong> Under
              British colonial rule (1757–1947) and during general urban sacks (e.g., Timur 1398,
              Nadir Shah 1739), millions of Indians perished across religious lines. Each record is
              explicitly tagged either <em>“Hindus specifically targeted”</em> or{' '}
              <em>“Indians broadly (Hindus among victims)”</em> so the historical record remains
              scrupulously accurate.
            </li>
            <li>
              <strong className="text-[#1C1917]">Specific Actors, Never Modern Communities:</strong>{' '}
              Perpetrators are always named as specific historical rulers, armies, tribunals,
              colonial institutions, or mobs—never as present-day religious or ethnic communities.
            </li>
            <li>
              <strong className="text-[#1C1917]">Comparative Contextual Balance:</strong> To ensure
              scholarly integrity, the archive explicitly includes documented records of temple
              spoliation by Hindu monarchs (e.g., King Harsha of Kashmir in Kalhana’s{' '}
              <em>Rajatarangini</em>) and documented temple protection and jizya abolition by Muslim
              rulers (e.g., Sultan Zain-ul-Abidin of Kashmir and Emperor Akbar’s Vrindavan grants).
            </li>
          </ol>
        </article>
      )}

      {/* Memorial & Primary Testimony */}
      {tab === 'memorial' && (
        <section className="space-y-6 max-w-4xl">
          <div className="bg-[#FAF8F4] border border-[#DDD7CB] p-6 rounded-sm">
            <h3 className="font-serif text-2xl font-semibold text-[#1C1917]">
              Memorial &amp; Primary Historical Testimony
            </h3>
            <p className="text-sm text-[#57534E] mt-1.5 leading-relaxed">
              Preserving sober, verifiable eyewitness words from contemporary observers, diplomatic
              cables, and statutory human rights commissions—presented in dignity without
              sensationalism.
            </p>
          </div>

          <div className="space-y-6">
            {memorialData.testimonies.map((item) => (
              <figure
                key={item.id}
                className="bg-white border border-[#DDD7CB] px-6 sm:px-8 py-6 rounded-sm"
              >
                <div className="text-xs font-mono text-[#78716C] flex flex-wrap items-center gap-2 mb-3">
                  <span>{item.year}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.region}</span>
                </div>
                <blockquote className="font-serif text-xl sm:text-2xl italic text-[#1C1917] leading-relaxed py-3 border-y border-[#EFECE4]">
                  “{item.excerpt}”
                </blockquote>
                <figcaption className="mt-3 text-xs text-[#57534E]">
                  <span className="font-medium text-[#1C1917]">{item.speaker}</span> — {item.source}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      {/* Bibliography & Source Library */}
      {tab === 'bibliography' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <section className="bg-white border border-[#DDD7CB] p-6 rounded-sm">
            <h3 className="font-serif text-2xl font-semibold text-[#1C1917] pb-3 border-b border-[#EFECE4]">
              Primary Chronicles, Archives &amp; Reports ({primarySources.length})
            </h3>
            <ul className="mt-4 divide-y divide-[#EFECE4] text-sm">
              {primarySources.map((s) => (
                <li key={s.id} className="py-3">
                  <div className="font-medium text-[#1C1917]">{s.title}</div>
                  <div className="text-xs text-[#57534E] mt-0.5">
                    {s.author} ({s.period_or_year})
                  </div>
                  <div className="text-xs text-[#78716C] mt-1">{s.reliability_note}</div>
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-white border border-[#DDD7CB] p-6 rounded-sm">
            <h3 className="font-serif text-2xl font-semibold text-[#1C1917] pb-3 border-b border-[#EFECE4]">
              Modern Historical Scholarship ({modernSources.length})
            </h3>
            <ul className="mt-4 divide-y divide-[#EFECE4] text-sm">
              {modernSources.map((s) => (
                <li key={s.id} className="py-3">
                  <div className="font-medium text-[#1C1917]">{s.title}</div>
                  <div className="text-xs text-[#57534E] mt-0.5">
                    {s.author} ({s.period_or_year})
                  </div>
                  <div className="text-xs text-[#78716C] mt-1">{s.reliability_note}</div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {/* Errata & Corrections Log */}
      {tab === 'errata' && (
        <section className="bg-white border border-[#DDD7CB] rounded-sm overflow-hidden max-w-4xl">
          <div className="px-6 py-4 border-b border-[#DDD7CB] bg-[#FAF8F4]">
            <h3 className="font-serif text-2xl font-semibold text-[#1C1917]">
              Public Errata &amp; Scholarly Corrections Log
            </h3>
            <p className="text-xs text-[#57534E] mt-1">
              Every revision to dates, casualty ranges, target scope classifications, or source
              reliability flags is versioned transparently.
            </p>
          </div>
          <div className="divide-y divide-[#EFECE4]">
            {memorialData.errata.map((entry) => (
              <div key={entry.id} className="px-6 py-4">
                <div className="text-xs font-mono text-[#78716C] flex flex-wrap items-center gap-2">
                  <span className="text-[#7C2D12] font-medium">{entry.id}</span>
                  <span aria-hidden="true">·</span>
                  <span>{entry.date}</span>
                  <span aria-hidden="true">·</span>
                  <span>Record: {entry.event_id}</span>
                  <span aria-hidden="true">·</span>
                  <span>{entry.type}</span>
                </div>
                <p className="text-sm text-[#292524] mt-1.5 leading-relaxed">{entry.description}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Contribution Guide & Folder Structure */}
      {tab === 'contribute' && (
        <article className="bg-white border border-[#DDD7CB] p-6 sm:p-8 rounded-sm space-y-6 max-w-4xl">
          <div>
            <h3 className="font-serif text-2xl font-semibold text-[#1C1917]">
              Data-Only Contribution Guide &amp; Repository Architecture
            </h3>
            <p className="text-sm text-[#44403C] mt-1.5 leading-relaxed">
              Historians and contributors can add new events, sources, or era boundary refinements
              strictly via versioned JSON/GeoJSON pull requests—without writing a single line of
              application code.
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-mono uppercase tracking-wider text-[#57534E]">
              1. Versioned Content Folder Structure
            </h4>
            <pre className="bg-[#FAF8F4] border border-[#DDD7CB] p-4 rounded-sm text-xs font-mono text-[#292524] overflow-x-auto leading-relaxed">
{`src/
├── data/
│   ├── events.json                   # Sourced historical records (validated by Zod)
│   ├── eras.json                     # Chronological eras (700 CE – 2025 CE)
│   ├── sources.json                  # Primary chronicles & modern scholarly bibliography
│   ├── gapAudit.json                 # Era gap-audit checklist & possible omissions
│   ├── memorialAndErrata.json        # Testimonies, historians' debates & errata log
│   └── boundaries/
│       ├── subcontinent_base.json    # Survey of India official modern outline + rivers
│       └── historical_eras.json      # Approximate era political zones (Schwartzberg)
├── lib/
│   ├── schema.ts                     # Anti-hallucination Zod schema & publish gate
│   ├── completeness.ts               # Era × Region × EventType matrix engine
│   ├── filters.ts                    # Public visibility gate, search & URL deep-links
│   └── engine.test.ts                # Automated node:test verification suite`}
            </pre>
          </div>

          <div className="space-y-2">
            <h4 className="text-xs font-mono uppercase tracking-wider text-[#57534E]">
              2. Step-by-Step Workflow to Add a New Event (No Code Changes)
            </h4>
            <ol className="list-decimal pl-5 space-y-2 text-sm text-[#292524] leading-relaxed">
              <li>
                Use the <strong>Submit Record</strong> modal in this app to draft and auto-validate
                your JSON object, or edit <code className="font-mono text-xs">src/data/events.json</code> directly.
              </li>
              <li>
                Attach at least one primary source ID (from{' '}
                <code className="font-mono text-xs">sources.json</code>) and at least one modern
                scholarly source ID.
              </li>
              <li>
                Provide a <code className="font-mono text-xs">casualty_range</code> with{' '}
                <code className="font-mono text-xs">low</code>,{' '}
                <code className="font-mono text-xs">high</code>, and an explicit{' '}
                <code className="font-mono text-xs">basis</code> string.
              </li>
              <li>
                Run <code className="font-mono text-xs">npx tsx --test src/lib/engine.test.ts</code>{' '}
                to verify schema compliance, anti-hallucination publish rules, and coverage matrix
                updates automatically.
              </li>
            </ol>
          </div>
        </article>
      )}
    </div>
  );
}
