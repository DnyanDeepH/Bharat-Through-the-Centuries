import type { Language } from '../types/archive';

export interface UIStrings {
  brand: string;
  navAtlas: string;
  navCenturies: string;
  navDatabase: string;
  navDebates: string;
  navCompleteness: string;
  navArchive: string;
  ctaSubmit: string;
  heroTitle: string;
  heroSubtitle: string;
  yearSliderLabel: string;
  allYears: string;
  upToYear: string;
  modeMarkers: string;
  modeHeatmap: string;
  playSpread: string;
  pauseSpread: string;
  resetFilters: string;
  searchPlaceholder: string;
  includeContextual: string;
  noEventsMatch: string;
  copyLink: string;
  linkCopied: string;
  primarySources: string;
  modernSources: string;
  historiansDebate: string;
  casualtyRangeLabel: string;
  targetScopeLabel: string;
  perpetratorLabel: string;
  confidenceLabel: string;
  boundaryNotice: string;
}

export const UI_STRINGS: Record<Language, UIStrings> = {
  en: {
    brand: 'Bharat Through the Centuries',
    navAtlas: 'Atlas',
    navCenturies: 'Centuries',
    navDatabase: 'Database',
    navDebates: 'Eras & Debates',
    navCompleteness: 'Completeness',
    navArchive: 'Archive',
    ctaSubmit: 'Submit Record',
    heroTitle: 'Bharat Through the Centuries: Persecution of Hindus, 700 CE to Present',
    heroSubtitle:
      'A sourced historical atlas, chronology, and completeness archive spanning undivided South Asia across Arab, Sultanate, Mughal, Portuguese, British colonial, Partition, and contemporary periods—paired with contextual comparative records and historians’ debates.',
    yearSliderLabel: 'Historical Timeline & Boundary Era',
    allYears: 'Full Span (700–2025 CE)',
    upToYear: 'Cumulative up to',
    modeMarkers: 'Scale Markers',
    modeHeatmap: 'Density Heatmap',
    playSpread: 'Play Chronological Spread',
    pauseSpread: 'Pause Spread',
    resetFilters: 'Reset Filters',
    searchPlaceholder: 'Search events, places, rulers, or sources...',
    includeContextual: 'Include contextual balance records (Hindu ruler spoliation & ruler protections)',
    noEventsMatch: 'No published events match the active filters.',
    copyLink: 'Copy Shareable Link',
    linkCopied: 'Link Copied',
    primarySources: 'Primary Historical Sources',
    modernSources: 'Modern Scholarly Sources',
    historiansDebate: 'Historians’ Debate & Historiographical Context',
    casualtyRangeLabel: 'Documented Scale / Casualty Range',
    targetScopeLabel: 'Analytical Target Scope',
    perpetratorLabel: 'Documented Actor / Authority',
    confidenceLabel: 'Evidentiary Confidence',
    boundaryNotice:
      'Pre-1947 political zones are approximate (Schwartzberg, Historical Atlas of South Asia). Modern India follows official Survey of India external boundaries.',
  },
  hi: {
    brand: 'शताब्दियों के पार भारत',
    navAtlas: 'मानचित्र',
    navCenturies: 'शताब्दी दृश्य',
    navDatabase: 'अभिलेख कोष',
    navDebates: 'कालखंड एवं विमर्श',
    navCompleteness: 'पूर्णता ऑडिट',
    navArchive: 'स्रोत एवं विधि',
    ctaSubmit: 'अभिलेख जोड़ें',
    heroTitle: 'शताब्दियों के पार भारत: हिंदुओं का उत्पीड़न, 700 ई. से वर्तमान तक',
    heroSubtitle:
      'अविभाजित दक्षिण एशिया का प्रामाणिक, स्रोत-आधारित ऐतिहासिक मानचित्र, समयरेखा और पूर्णता अभिलेखागार—जिसमें प्रारंभिक अरब, सल्तनत, मुगल, पुर्तगाली, ब्रिटिश औपनिवेशिक, विभाजन व समकालीन कालखंडों के साथ संदर्भात्मक संतुलन अभिलेख एवं इतिहासकारों का विमर्श सम्मिलित है।',
    yearSliderLabel: 'ऐतिहासिक समयरेखा एवं सीमा कालखंड',
    allYears: 'संपूर्ण कालखंड (700–2025 ई.)',
    upToYear: 'वर्ष तक संचयी:',
    modeMarkers: 'प्रमाण-आधारित चिह्न',
    modeHeatmap: 'सघनता मानचित्र',
    playSpread: 'कालानुक्रमिक प्रसार चलाएँ',
    pauseSpread: 'विराम दें',
    resetFilters: 'फ़िल्टर रीसेट करें',
    searchPlaceholder: 'घटना, स्थान, शासक या स्रोत खोजें...',
    includeContextual: 'संदर्भात्मक संतुलन अभिलेख शामिल करें (हिंदू शासक लूट एवं मंदिर संरक्षण)',
    noEventsMatch: 'चयनित फ़िल्टर से कोई प्रकाशित अभिलेख मेल नहीं खाता।',
    copyLink: 'साझा लिंक कॉपी करें',
    linkCopied: 'लिंक कॉपी हुआ',
    primarySources: 'प्राथमिक ऐतिहासिक स्रोत',
    modernSources: 'आधुनिक विद्वत् स्रोत',
    historiansDebate: 'इतिहासकारों का विमर्श एवं ऐतिहासिक संदर्भ',
    casualtyRangeLabel: 'दस्तावेज़ीकृत हताहत / प्रभाव सीमा',
    targetScopeLabel: 'लक्षित समुदाय वर्गीकरण',
    perpetratorLabel: 'उत्तरदायी शासक / संस्था / समूह',
    confidenceLabel: 'साक्ष्य विश्वसनीयता स्तर',
    boundaryNotice:
      '1947-पूर्व राजनीतिक सीमाएँ अनुमानित हैं (श्वार्ट्ज़बर्ग एटलस)। आधुनिक भारत की बाह्य सीमाएँ भारतीय सर्वेक्षण विभाग (Survey of India) के आधिकारिक मानकों के अनुरूप हैं।',
  },
};
