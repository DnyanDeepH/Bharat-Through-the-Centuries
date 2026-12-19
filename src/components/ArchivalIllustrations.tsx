import { useState } from 'react';
import type { MiniaturePlateMeta } from '../lib/visualPlates';
import type { Language } from '../types/archive';
import type { RegionalMotifType } from '../lib/visualStories';

export type TempleElevationType =
  | 'nagara'
  | 'kashmiri'
  | 'monastic'
  | 'kalinga'
  | 'dravida'
  | 'konkan';

interface MiniatureFolioPlateProps {
  plate: MiniaturePlateMeta;
  lang?: Language;
  aspectClass?: string;
  showCaption?: boolean;
  className?: string;
}

/**
 * Resilient Classical Indian miniature plate renderer with styled archival fallback
 * (Zero-Broken-Image Policy) and optional museum figure caption.
 */
export function MiniatureFolioPlate({
  plate,
  lang = 'en',
  aspectClass = 'aspect-[4/3]',
  showCaption = true,
  className = '',
}: MiniatureFolioPlateProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const title = lang === 'hi' ? plate.titleHi : plate.titleEn;
  const caption = lang === 'hi' ? plate.captionHi : plate.captionEn;

  return (
    <figure className={`m-0 ${className}`}>
      <div
        className={`relative w-full ${aspectClass} overflow-hidden bg-[#EFECE4] border border-[#D6CEBE] rounded-xs`}
      >
        {!imgFailed ? (
          <img
            src={plate.src}
            alt={title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover block"
          />
        ) : (
          <div
            className={`w-full h-full bg-gradient-to-br ${plate.fallbackGradient} flex flex-col items-center justify-center p-6 text-center`}
          >
            <svg
              viewBox="0 0 80 60"
              className="w-16 h-12 text-[#7C2D12]/60 mb-2"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              aria-hidden="true"
            >
              <path d="M10 50 L70 50 M22 50 L28 24 L40 10 L52 24 L58 50" />
              <circle cx="40" cy="8" r="2.5" />
              <path d="M16 50 L16 36 L24 36 M64 50 L64 36 L56 36" />
            </svg>
            <span className="font-mono text-[10px] uppercase tracking-widest text-[#57534E]">
              {plate.figureNumber}
            </span>
            <span className="font-serif text-sm font-semibold text-[#1C1917] mt-1 max-w-xs">
              {title}
            </span>
          </div>
        )}
      </div>
      {showCaption && (
        <figcaption className="mt-2 text-xs font-serif italic text-[#57534E] leading-snug">
          <span className="not-italic font-mono text-[10px] uppercase tracking-wider text-[#78716C] mr-1.5">
            {plate.figureNumber} —
          </span>
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

/**
 * Handcrafted museum archival inline SVG architectural elevations representing
 * six distinct classical temple and monastic building traditions across Undivided Bharat.
 */
export function TempleElevationSvg({
  type,
  className = 'w-full h-36',
}: {
  type: TempleElevationType;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 260 130"
      className={className}
      fill="none"
      role="img"
      aria-label={`Archival architectural line drawing: ${type} temple elevation`}
    >
      {/* Subtle archival drafting grid */}
      <line x1="16" y1="114" x2="244" y2="114" stroke="#8C7E6A" strokeWidth="1.2" />
      <line x1="24" y1="118" x2="236" y2="118" stroke="#C9BFA9" strokeWidth="0.75" />

      {type === 'nagara' && (
        <g stroke="#5C3A21" strokeWidth="1.25" strokeLinejoin="round">
          {/* Plinth / Jagati */}
          <rect x="42" y="102" width="176" height="12" fill="#EFE7D8" />
          {/* Curvilinear Shikhara */}
          <path
            d="M84 102 C86 72, 92 44, 108 24 L120 24 C136 44, 142 72, 144 102 Z"
            fill="#F7F1E5"
          />
          {/* Horizontal Bhumi bands */}
          <line x1="88" y1="84" x2="140" y2="84" strokeWidth="0.8" />
          <line x1="91" y1="68" x2="137" y2="68" strokeWidth="0.8" />
          <line x1="96" y1="52" x2="132" y2="52" strokeWidth="0.8" />
          <line x1="102" y1="38" x2="126" y2="38" strokeWidth="0.8" />
          {/* Urushringa mini-spires */}
          <path d="M74 102 C76 84, 80 74, 86 68" strokeWidth="1" />
          <path d="M154 102 C152 84, 148 74, 142 68" strokeWidth="1" />
          {/* Amalaka & Kalasha finial */}
          <ellipse cx="114" cy="21" rx="9" ry="3.2" fill="#D4A359" />
          <path d="M114 18 L114 10 M111 14 L117 14" stroke="#7C2D12" strokeWidth="1.3" />
          {/* Stepped Mandapa */}
          <path d="M144 102 L144 74 L176 58 L208 74 L208 102 Z" fill="#F3ECDE" />
          <line x1="152" y1="74" x2="200" y2="74" strokeWidth="0.8" />
          <line x1="160" y1="66" x2="192" y2="66" strokeWidth="0.8" />
          <path d="M158 102 L158 84 M176 102 L176 84 M194 102 L194 84" strokeWidth="1" />
          {/* Sanctum doorway */}
          <rect x="108" y="82" width="12" height="20" fill="#7C2D12" fillOpacity="0.18" />
        </g>
      )}

      {type === 'kashmiri' && (
        <g stroke="#3E4B5B" strokeWidth="1.25" strokeLinejoin="round">
          {/* Karkota stone plinth */}
          <rect x="34" y="102" width="192" height="12" fill="#EAE6DF" />
          {/* Flanking peristyle colonnade */}
          <rect x="42" y="68" width="44" height="34" fill="#F4F1EA" />
          <rect x="174" y="68" width="44" height="34" fill="#F4F1EA" />
          <path d="M52 102 L52 78 Q58 70 64 78 L64 102 M72 102 L72 78 Q78 70 84 78 L84 102" strokeWidth="0.9" />
          <path d="M182 102 L182 78 Q188 70 194 78 L194 102 M200 102 L200 78 Q206 70 212 78 L212 102" strokeWidth="0.9" />
          {/* Central Martand sanctuary with dual pyramidal roof & Gandharan trefoil pediment */}
          <rect x="92" y="54" width="76" height="48" fill="#F8F5EE" />
          <polygon points="86,54 130,30 174,54" fill="#E6DFD3" />
          <polygon points="98,36 130,14 162,36" fill="#EFEAE0" />
          {/* Trefoil arch entrance */}
          <path
            d="M114 102 L114 78 C110 72, 114 64, 121 66 C124 58, 136 58, 139 66 C146 64, 150 72, 146 78 L146 102 Z"
            fill="#1E3A8A"
            fillOpacity="0.14"
            stroke="#1E3A8A"
            strokeWidth="1.2"
          />
          <polygon points="104,76 130,44 156,76" fill="none" stroke="#7C2D12" strokeWidth="1" />
        </g>
      )}

      {type === 'monastic' && (
        <g stroke="#7C3B22" strokeWidth="1.2" strokeLinejoin="round">
          {/* Terracotta brick vihara base */}
          <rect x="30" y="96" width="200" height="18" fill="#EFE0D0" />
          {/* Multi-storeyed monastic quadrangle wings */}
          <rect x="38" y="64" width="60" height="32" fill="#F6ECE1" />
          <rect x="162" y="64" width="60" height="32" fill="#F6ECE1" />
          {/* Scholar cell arches */}
          {[46, 62, 78].map((x) => (
            <path key={x} d={`M${x} 96 L${x} 76 Q${x + 5} 70 ${x + 10} 76 L${x + 10} 96`} strokeWidth="0.9" />
          ))}
          {[170, 186, 202].map((x) => (
            <path key={x} d={`M${x} 96 L${x} 76 Q${x + 5} 70 ${x + 10} 76 L${x + 10} 96`} strokeWidth="0.9" />
          ))}
          {/* Central Great Stupa / Mahavihara spire (Nalanda) */}
          <rect x="102" y="76" width="56" height="20" fill="#EBD7C3" />
          <rect x="110" y="56" width="40" height="20" fill="#F3E5D5" />
          <path d="M116 56 C116 32, 144 32, 144 56 Z" fill="#F8F0E6" />
          <rect x="125" y="28" width="10" height="6" fill="#D4A359" />
          <line x1="130" y1="28" x2="130" y2="14" stroke="#7C2D12" strokeWidth="1.3" />
          <line x1="124" y1="20" x2="136" y2="20" strokeWidth="1" />
          <line x1="126" y1="16" x2="134" y2="16" strokeWidth="1" />
        </g>
      )}

      {type === 'kalinga' && (
        <g stroke="#6A381F" strokeWidth="1.25" strokeLinejoin="round">
          {/* Fortified Prakara base */}
          <rect x="36" y="102" width="188" height="12" fill="#EFE7D8" />
          {/* Tall ribbed Rekha-Deula */}
          <path
            d="M72 102 L72 60 C74 38, 84 24, 96 20 L108 20 C120 24, 130 38, 132 60 L132 102 Z"
            fill="#F8F2E6"
          />
          <line x1="88" y1="26" x2="86" y2="102" strokeWidth="0.7" />
          <line x1="102" y1="22" x2="102" y2="102" strokeWidth="0.7" />
          <line x1="116" y1="26" x2="118" y2="102" strokeWidth="0.7" />
          <ellipse cx="102" cy="17" rx="11" ry="3.5" fill="#D4A359" />
          <circle cx="102" cy="10" r="3" fill="none" stroke="#7C2D12" strokeWidth="1.2" />
          {/* Pidha-Deula (Jagamohana) stepped roof */}
          <rect x="132" y="76" width="54" height="26" fill="#F2E9D8" />
          <polygon points="130,76 159,46 188,76" fill="#EADCC6" />
          <line x1="136" y1="70" x2="182" y2="70" strokeWidth="0.8" />
          <line x1="142" y1="64" x2="176" y2="64" strokeWidth="0.8" />
          <line x1="148" y1="58" x2="170" y2="58" strokeWidth="0.8" />
          {/* Nata-Mandapa */}
          <rect x="186" y="84" width="32" height="18" fill="#F7F1E5" />
          <polygon points="184,84 202,68 220,84" fill="#EFE4D2" />
        </g>
      )}

      {type === 'dravida' && (
        <g stroke="#4E3B2B" strokeWidth="1.25" strokeLinejoin="round">
          {/* Granite prakara wall */}
          <rect x="28" y="96" width="204" height="18" fill="#EBE3D5" />
          {/* Towering stepped Gopuram gateway */}
          <polygon points="84,96 98,22 162,22 176,96" fill="#F6EFE2" />
          {[34, 46, 58, 70, 82].map((y, idx) => (
            <line
              key={y}
              x1={96 - idx * 2.5}
              x2={164 + idx * 2.5}
              y1={y}
              y2={y}
              strokeWidth="0.9"
            />
          ))}
          {/* Barrel-vaulted Sala crown with Kalashas */}
          <path d="M98 22 Q130 10 162 22 Z" fill="#D4A359" fillOpacity="0.65" />
          {[108, 119, 130, 141, 152].map((x) => (
            <line key={x} x1={x} y1="16" x2={x} y2="10" stroke="#7C2D12" strokeWidth="1.2" />
          ))}
          {/* Central entrance portal */}
          <rect x="118" y="76" width="24" height="38" fill="#1C1917" fillOpacity="0.14" />
          {/* Pillared Mandapa silhouettes */}
          <line x1="42" y1="96" x2="42" y2="114" strokeWidth="1.2" />
          <line x1="60" y1="96" x2="60" y2="114" strokeWidth="1.2" />
          <line x1="200" y1="96" x2="200" y2="114" strokeWidth="1.2" />
          <line x1="218" y1="96" x2="218" y2="114" strokeWidth="1.2" />
        </g>
      )}

      {type === 'konkan' && (
        <g stroke="#5E3A28" strokeWidth="1.25" strokeLinejoin="round">
          {/* Laterite plinth & sacred tank */}
          <rect x="34" y="102" width="192" height="12" fill="#EFE4D6" />
          {/* Tall octagonal Deepstambha lamp tower */}
          <polygon points="62,102 68,26 80,26 86,102" fill="#FAF6EE" />
          {[40, 54, 68, 82].map((y) => (
            <line key={y} x1="64" y1={y} x2="84" y2={y} strokeWidth="0.85" />
          ))}
          <circle cx="74" cy="21" r="4.5" fill="#D4A359" />
          <line x1="74" y1="16" x2="74" y2="10" stroke="#7C2D12" strokeWidth="1.3" />
          {/* Sloped monsoon terracotta roof & octagonal dome */}
          <rect x="108" y="74" width="104" height="28" fill="#F8F3EA" />
          <polygon points="100,74 160,52 220,74" fill="#D89A78" fillOpacity="0.45" />
          <path d="M142 54 C142 34, 178 34, 178 54 Z" fill="#FAF6EE" />
          <line x1="160" y1="34" x2="160" y2="24" stroke="#7C2D12" strokeWidth="1.3" />
          {/* Arched veranda */}
          <path d="M122 102 L122 86 Q130 78 138 86 L138 102" strokeWidth="0.95" />
          <path d="M152 102 L152 84 Q160 76 168 84 L168 102" strokeWidth="0.95" fill="#7C2D12" fillOpacity="0.12" />
          <path d="M182 102 L182 86 Q190 78 198 86 L198 102" strokeWidth="0.95" />
        </g>
      )}
    </svg>
  );
}

/**
 * Clean miniature archival physiographic emblem SVGs for Regional Impact Infographic Cards.
 */
export function RegionalMotifSvg({
  motif,
  className = 'w-10 h-10 shrink-0',
}: {
  motif: RegionalMotifType;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 44 44"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <rect x="1" y="1" width="42" height="42" rx="2" fill="#F8F5EE" stroke="#DDD7CB" strokeWidth="1" />
      {motif === 'gangetic' && (
        <g stroke="#7C2D12" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 24 L15 13 L18 24 M26 24 L29 10 L32 24" />
          <path d="M8 29 Q16 25 22 29 T36 29" stroke="#1E3A8A" />
          <path d="M8 34 Q16 30 22 34 T36 34" stroke="#1E3A8A" strokeOpacity="0.55" />
        </g>
      )}
      {motif === 'himalaya_kashmir' && (
        <g stroke="#1E3A8A" strokeWidth="1.25" strokeLinejoin="round">
          <path d="M6 31 L16 14 L23 24 L30 11 L38 31 Z" fill="#E8EDF5" />
          <path d="M13 19 L16 17 L19 19 M27 16 L30 14 L33 16" stroke="#7C2D12" />
        </g>
      )}
      {motif === 'bengal_delta' && (
        <g stroke="#1E3A8A" strokeWidth="1.2" strokeLinecap="round">
          <path d="M22 9 C22 17, 15 21, 10 34 M22 9 C22 18, 22 24, 22 34 M22 9 C22 17, 29 21, 34 34" />
          <path d="M12 24 L20 24 L18 20 L14 20 Z" stroke="#7C2D12" fill="#F4E5D2" />
        </g>
      )}
      {motif === 'indus_punjab' && (
        <g stroke="#1E3A8A" strokeWidth="1.2" strokeLinecap="round">
          <path d="M11 10 C15 18, 17 26, 22 35" />
          <path d="M17 10 C19 18, 20 26, 22 35" />
          <path d="M23 10 C23 18, 22 26, 22 35" />
          <path d="M29 10 C26 18, 24 26, 22 35" />
          <path d="M35 10 C30 18, 26 26, 22 35" stroke="#7C2D12" />
        </g>
      )}
      {motif === 'western_coast' && (
        <g stroke="#7C2D12" strokeWidth="1.25" strokeLinejoin="round">
          <path d="M14 28 C15 18, 18 12, 22 9 C26 12, 29 18, 30 28 Z" fill="#F5E8D6" />
          <path d="M7 33 Q14 29 22 33 T37 33" stroke="#1E3A8A" />
        </g>
      )}
      {motif === 'deccan_south' && (
        <g stroke="#7C2D12" strokeWidth="1.25" strokeLinejoin="round">
          <polygon points="13,33 17,12 27,12 31,33" fill="#F5E8D6" />
          <line x1="15" y1="20" x2="29" y2="20" strokeWidth="0.9" />
          <line x1="14" y1="26" x2="30" y2="26" strokeWidth="0.9" />
          <path d="M17 12 Q22 8 27 12" />
        </g>
      )}
      {motif === 'frontier_gandhara' && (
        <g stroke="#78350F" strokeWidth="1.25" strokeLinejoin="round">
          <path d="M6 33 L15 15 L22 24 L29 15 L38 33" fill="#EFE7D8" />
          <path d="M18 33 L22 24 L26 33" stroke="#7C2D12" strokeDasharray="2 2" />
        </g>
      )}
    </svg>
  );
}
