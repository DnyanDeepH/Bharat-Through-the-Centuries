import { useState } from 'react';
import { BookOpen, Landmark, Route } from 'lucide-react';
import { MINIATURE_PLATES } from '../lib/visualPlates';
import { UI_STRINGS } from '../lib/i18n';
import type { Language } from '../types/archive';

interface ExhibitionBannerProps {
  lang: Language;
  publicCount: number;
  sourcesCount: number;
  matrixPercent: number;
  gapVerifiedCount: number;
  gapTotalCount: number;
  onStartGuidedStory: () => void;
  onExploreHeritage: () => void;
  onFocusAnimatedRoutes: () => void;
}

export function ExhibitionBanner({
  lang,
  publicCount,
  sourcesCount,
  matrixPercent,
  gapVerifiedCount,
  gapTotalCount,
  onStartGuidedStory,
  onExploreHeritage,
  onFocusAnimatedRoutes,
}: ExhibitionBannerProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const t = UI_STRINGS[lang];
  const heroPlate = MINIATURE_PLATES.hero_bharat;

  return (
    <section
      data-testid="exhibition-showcase-banner"
      aria-label="Illustrated Historical Exhibition Banner"
      className="relative overflow-hidden rounded-sm border border-[#CFC6B4] bg-[#241C16]"
    >
      {/* Background Panoramic Miniature Folio */}
      <div className="absolute inset-0">
        {!imgFailed ? (
          <img
            src={heroPlate.src}
            alt={lang === 'hi' ? heroPlate.titleHi : heroPlate.titleEn}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center opacity-85"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#3B2A1E] via-[#261E18] to-[#1C1917]" />
        )}
        {/* Measured Contrast Scrim for WCAG AA Legibility across all image regions */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#181310]/94 via-[#1C1612]/80 to-[#1C1612]/35"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#181310]/85 via-transparent to-[#181310]/30"
        />
      </div>

      {/* Compact Map-First Exhibition Header & Entry Points */}
      <div className="relative z-10 px-5 sm:px-7 py-4 sm:py-5 flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <div className="max-w-3xl space-y-1.5">
            <p className="text-[10.5px] font-mono uppercase tracking-[0.18em] text-[#E6D5B8]">
              {t.heroEyebrow}
            </p>
            <h1 className="font-serif text-xl sm:text-2xl lg:text-[30px] font-semibold text-[#FAF7F0] leading-[1.15] [text-wrap:balance]">
              {t.heroTitle}
            </h1>
            <p className="text-xs sm:text-[13.5px] text-[#E7E1D6] leading-relaxed max-w-2xl">
              {t.heroSubtitle}
            </p>
          </div>

          {/* Direct Interactive Visual Entry Controls */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="banner-cta-guided-story"
              onClick={onStartGuidedStory}
              className="px-3.5 py-1.5 text-xs font-medium text-[#FAF7F0] bg-[#8C3415] hover:bg-[#A63E19] border border-[#C7764D]/40 rounded-xs inline-flex items-center gap-1.5 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF7F0]"
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              {t.bannerCtaStory}
            </button>

            <button
              type="button"
              data-testid="banner-cta-heritage"
              onClick={onExploreHeritage}
              className="px-3 py-1.5 text-xs font-medium text-[#FAF7F0] bg-[#1C1917]/75 hover:bg-[#1C1917]/95 border border-[#E6D5B8]/35 rounded-xs inline-flex items-center gap-1.5 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF7F0]"
            >
              <Landmark className="w-3.5 h-3.5 shrink-0 text-[#E6D5B8]" aria-hidden="true" />
              {t.bannerCtaHeritage}
            </button>

            <button
              type="button"
              data-testid="banner-cta-routes"
              onClick={onFocusAnimatedRoutes}
              className="px-3 py-1.5 text-xs font-medium text-[#FAF7F0] bg-[#1C1917]/75 hover:bg-[#1C1917]/95 border border-[#E6D5B8]/35 rounded-xs inline-flex items-center gap-1.5 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FAF7F0]"
            >
              <Route className="w-3.5 h-3.5 shrink-0 text-[#E6D5B8]" aria-hidden="true" />
              {t.bannerCtaRoutes}
            </button>
          </div>
        </div>

        {/* Quiet Unboxed Operational Archive Ribbon + Miniature Plate Credit */}
        <div className="pt-2.5 border-t border-[#FAF7F0]/18 flex flex-col lg:flex-row lg:items-center justify-between gap-1.5 text-[11px] text-[#DFD7C8] font-mono tabular-nums">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
            <span>
              <strong className="text-[#FAF7F0]">{publicCount}</strong> {t.statDualSourced}
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-[#9A8F7D]">
              ·
            </span>
            <span>
              <strong className="text-[#FAF7F0]">{sourcesCount}</strong> {t.statSources}
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-[#9A8F7D]">
              ·
            </span>
            <span>
              {t.statMatrix}: <strong className="text-[#FAF7F0]">{matrixPercent}%</strong> ({t.statNoBlank})
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-[#9A8F7D]">
              ·
            </span>
            <span>
              {t.statGapAudit}:{' '}
              <strong className="text-[#A7F3D0]">
                {gapVerifiedCount}/{gapTotalCount}
              </strong>{' '}
              {t.statVerified}
            </span>
          </div>
          <span className="font-serif italic text-[11px] text-[#D8CCB8] shrink-0">
            {heroPlate.figureNumber} · {heroPlate.schoolNote}
          </span>
        </div>
      </div>
    </section>
  );
}
