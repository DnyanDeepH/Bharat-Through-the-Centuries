import type { Language, SourceReliability } from '../types/archive';

export interface ReliabilityMeta {
  en: string;
  hi: string;
  tone: 'caution' | 'verified' | 'archival' | 'scholarly' | 'epigraphic' | 'commission' | 'rights';
}

export const SOURCE_RELIABILITY_META: Record<SourceReliability, ReliabilityMeta> = {
  contemporary_chronicle: {
    en: 'Contemporary Chronicle',
    hi: 'समकालीन वृत्तांत',
    tone: 'verified',
  },
  partly_legendary: {
    en: 'Partly Legendary — Verify',
    hi: 'आंशिक किम्वदंती — सत्यापित करें',
    tone: 'caution',
  },
  archival_official: {
    en: 'Official Archive',
    hi: 'आधिकारिक अभिलेख',
    tone: 'archival',
  },
  epigraphic: {
    en: 'In-Situ Epigraphy',
    hi: 'शिलालेख / अभिलेखीय साक्ष्य',
    tone: 'epigraphic',
  },
  commission_report: {
    en: 'Inquiry Commission',
    hi: 'जांच आयोग रिपोर्ट',
    tone: 'commission',
  },
  human_rights_report: {
    en: 'Human Rights Report',
    hi: 'मानवाधिकार रिपोर्ट',
    tone: 'rights',
  },
  modern_scholarship: {
    en: 'Modern Scholarship',
    hi: 'आधुनिक विद्वत् शोध',
    tone: 'scholarly',
  },
};

export interface UIStrings {
  brand: string;
  navAtlas: string;
  navCenturies: string;
  navDatabase: string;
  navDebates: string;
  navCompleteness: string;
  navArchive: string;
  ctaSubmit: string;
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  bannerCtaStory: string;
  bannerCtaHeritage: string;
  bannerCtaRoutes: string;
  statDualSourced: string;
  statSources: string;
  statMatrix: string;
  statGapAudit: string;
  statVerified: string;
  statNoBlank: string;
  yearSliderLabel: string;
  allYears: string;
  upToYear: string;
  filterToSliderYear: string;
  modeMarkers: string;
  modeHeatmap: string;
  map2dAtlas: string;
  map3dRelief: string;
  ancientOn: string;
  ancientOff: string;
  routesOn: string;
  routesOff: string;
  boundariesOn: string;
  boundariesOff: string;
  routeFilterAll: string;
  routeFilterCampaigns: string;
  routeFilterExodus: string;
  flyoverButton: string;
  flyoverExit: string;
  flyoverPrev: string;
  flyoverNext: string;
  flyoverPlay: string;
  flyoverPause: string;
  flyoverInspect: string;
  flyoverLabel: string;
  keyLabel: string;
  keyTargeted: string;
  keyBroad: string;
  keyContextual: string;
  keyCampaign: string;
  keyExodus: string;
  keyUttarapatha: string;
  recordsSingular: string;
  recordsPlural: string;
  dragToPan: string;
  labels3d: string;
  hint3d: string;
  presetOverview: string;
  presetNw: string;
  presetGangetic: string;
  presetDeccan: string;
  presetBengal: string;
  playSpread: string;
  pauseSpread: string;
  resetFilters: string;
  searchPlaceholder: string;
  showingRecords: string;
  publishedRecords: string;
  includeContextual: string;
  noEventsMatch: string;
  chronologicalIndex: string;
  fullTable: string;
  copyLink: string;
  linkCopied: string;
  copyCitation: string;
  citationCopied: string;
  downloadMd: string;
  downloadJson: string;
  primarySources: string;
  modernSources: string;
  noPrimaryWarning: string;
  noModernWarning: string;
  sourceCautionPrefix: string;
  sourceCaveatPrefix: string;
  historiansDebate: string;
  historicalSummary: string;
  casualtyRangeLabel: string;
  scaleBasisLabel: string;
  targetScopeLabel: string;
  perpetratorLabel: string;
  victimsLabel: string;
  locationCoordsLabel: string;
  dateUncertaintyLabel: string;
  documentedFormsLabel: string;
  confidenceLabel: string;
  relatedHeritageHeading: string;
  reviewedByLabel: string;
  lastUpdatedLabel: string;
  closeLabel: string;
  boundaryNotice: string;
  filterEraLabel: string;
  filterRegionLabel: string;
  filterTypeLabel: string;
  filterActorLabel: string;
  filterConfidenceLabel: string;
  filterScopeLabel: string;
  allEras: string;
  allRegions: string;
  allForms: string;
  allActors: string;
  allConfidence: string;
  allScopes: string;
  footerTitle: string;
  footerNote: string;
  footerCompleteness: string;
  footerMethodology: string;
  footerContribute: string;
  scopeLabelShort: string;
  scaleLabelShort: string;
  confidenceLabelShort: string;
  sourceLabelShort: string;
  localSavedNotice: string;
  resetLocalChanges: string;
  submitModalEyebrow: string;
  submitModalTitle: string;
  submitBtn: string;
  cancelBtn: string;
  doneBtn: string;
  localDraftSavedHint: string;
}

export const UI_STRINGS: Record<Language, UIStrings> = {
  en: {
    brand: 'Bharat Through the Centuries',
    navAtlas: 'Atlas',
    navCenturies: 'Centuries',
    navDatabase: 'Database',
    navDebates: 'Stories & Eras',
    navCompleteness: 'Completeness',
    navArchive: 'Archive',
    ctaSubmit: 'Submit Record',
    heroEyebrow: 'Illustrated Historical Atlas & Sourced Archive · 700 CE – 2025 CE',
    heroTitle: 'Bharat Through the Centuries: Persecution of Hindus, 700 CE to Present',
    heroSubtitle:
      'A sourced historical atlas spanning undivided South Asia across Arab, Sultanate, Mughal, Portuguese, British colonial, Partition, and contemporary eras—with contextual balance records and historians’ debates.',
    bannerCtaStory: 'Begin Guided Story',
    bannerCtaHeritage: 'Temple Heritage',
    bannerCtaRoutes: 'Animated Routes',
    statDualSourced: 'dual-sourced records',
    statSources: 'primary & modern sources',
    statMatrix: 'Matrix',
    statGapAudit: 'Gap audit',
    statVerified: 'verified',
    statNoBlank: '0 blank cells',
    yearSliderLabel: 'Historical Timeline & Boundary Era',
    allYears: 'Full Span (700–2025 CE)',
    upToYear: 'Cumulative up to',
    filterToSliderYear: 'Filter map to slider year',
    modeMarkers: 'Markers',
    modeHeatmap: 'Heatmap',
    map2dAtlas: '2D Atlas',
    map3dRelief: '3D Relief',
    ancientOn: 'Ancient: On',
    ancientOff: 'Ancient: Off',
    routesOn: 'Routes: On',
    routesOff: 'Routes: Off',
    boundariesOn: 'Boundaries: On',
    boundariesOff: 'Boundaries: Off',
    routeFilterAll: 'All',
    routeFilterCampaigns: 'Campaigns',
    routeFilterExodus: 'Exodus',
    flyoverButton: 'Story Flyover',
    flyoverExit: 'Exit Flyover',
    flyoverPrev: 'Prev',
    flyoverNext: 'Next',
    flyoverPlay: 'Auto-Play',
    flyoverPause: 'Pause',
    flyoverInspect: 'Open Dossier',
    flyoverLabel: 'Synced Flyover',
    keyLabel: 'Key:',
    keyTargeted: 'Hindus specifically targeted',
    keyBroad: 'Indians broadly',
    keyContextual: 'Contextual record',
    keyCampaign: 'Campaign corridor',
    keyExodus: 'Exodus / displacement',
    keyUttarapatha: 'Uttarapatha & Sarasvati',
    recordsSingular: 'record',
    recordsPlural: 'records',
    dragToPan: 'Drag to pan',
    labels3d: 'Labels',
    hint3d: 'Drag to orbit · Scroll to zoom · Right-drag to pan',
    presetOverview: 'Overview',
    presetNw: 'NW Passes',
    presetGangetic: 'Gangetic',
    presetDeccan: 'Deccan',
    presetBengal: 'Bengal',
    playSpread: 'Play Spread',
    pauseSpread: 'Pause Spread',
    resetFilters: 'Reset Filters',
    searchPlaceholder: 'Search events, places, rulers, or sources...',
    showingRecords: 'Showing',
    publishedRecords: 'published records',
    includeContextual:
      'Include contextual balance records (Hindu ruler spoliation & ruler protections)',
    noEventsMatch: 'No published events match the active filters.',
    chronologicalIndex: 'Chronological Index',
    fullTable: 'Full Table',
    copyLink: 'Copy Link',
    linkCopied: 'Link Copied',
    copyCitation: 'Copy Citation',
    citationCopied: 'Citation Copied',
    downloadMd: 'Dossier .md',
    downloadJson: 'JSON',
    primarySources: 'Primary Historical Sources',
    modernSources: 'Modern Scholarly Sources',
    noPrimaryWarning: 'No primary source verified — record restricted from public map.',
    noModernWarning: 'No modern scholarly source verified — record restricted from public map.',
    sourceCautionPrefix: 'Source Caution:',
    sourceCaveatPrefix: 'Caveat:',
    historiansDebate: 'Historians’ Debate & Historiographical Context',
    historicalSummary: 'Historical Summary',
    casualtyRangeLabel: 'Documented Scale / Casualty Range',
    scaleBasisLabel: 'Basis:',
    targetScopeLabel: 'Analytical Target Scope',
    perpetratorLabel: 'Documented Actor / Authority',
    victimsLabel: 'Victims / Affected Communities',
    locationCoordsLabel: 'Location & Coordinates',
    dateUncertaintyLabel: 'Date Precision & Uncertainty',
    documentedFormsLabel: 'Documented Forms',
    confidenceLabel: 'Evidentiary Confidence',
    relatedHeritageHeading: 'Temple Heritage & Architectural Context',
    reviewedByLabel: 'Reviewed by:',
    lastUpdatedLabel: 'Last updated:',
    closeLabel: 'Close',
    boundaryNotice:
      'Pre-1947 political zones are approximate (Schwartzberg Atlas). Modern India follows official Survey of India external boundaries.',
    filterEraLabel: 'Historical Era',
    filterRegionLabel: 'Region (Undivided Bharat)',
    filterTypeLabel: 'Form / Event Type',
    filterActorLabel: 'Actor / Authority Category',
    filterConfidenceLabel: 'Source Confidence',
    filterScopeLabel: 'Target Scope Accuracy Tag',
    allEras: 'All Eras (700–2025)',
    allRegions: 'All Regions',
    allForms: 'All Forms',
    allActors: 'All Actors',
    allConfidence: 'All Confidence Tiers',
    allScopes: 'All Target Scopes',
    footerTitle: 'Bharat Through the Centuries (700 CE – Present)',
    footerNote:
      'Sober, dual-sourced historical documentation. Every record identifies specific historical rulers, armies, tribunals, or institutions—never present-day communities. Modern Republic of India external borders conform to Survey of India official maps.',
    footerCompleteness: 'Completeness Engine',
    footerMethodology: 'Methodology & Errata',
    footerContribute: 'Contribute Event',
    scopeLabelShort: 'Scope:',
    scaleLabelShort: 'Scale:',
    confidenceLabelShort: 'Confidence:',
    sourceLabelShort: 'Source:',
    localSavedNotice: 'local browser changes saved',
    resetLocalChanges: 'Reset Local Changes',
    submitModalEyebrow: 'Anti-Hallucination Submission Protocol',
    submitModalTitle: 'Submit a Historical Record',
    submitBtn: 'Validate & Save Draft Locally',
    cancelBtn: 'Cancel',
    doneBtn: 'Done',
    localDraftSavedHint: 'Saved locally in your browser so drafts and promotions survive page refreshes.',
  },
  hi: {
    brand: 'शताब्दियों के पार भारत',
    navAtlas: 'मानचित्र',
    navCenturies: 'शताब्दी दृश्य',
    navDatabase: 'अभिलेख कोष',
    navDebates: 'कथाएँ एवं कालखंड',
    navCompleteness: 'पूर्णता ऑडिट',
    navArchive: 'स्रोत एवं विधि',
    ctaSubmit: 'अभिलेख जोड़ें',
    heroEyebrow: 'सचित्र ऐतिहासिक मानचित्र एवं स्रोत-आधारित अभिलेखागार · 700 ई. – 2025 ई.',
    heroTitle: 'शताब्दियों के पार भारत: हिंदुओं का उत्पीड़न, 700 ई. से वर्तमान तक',
    heroSubtitle:
      'अविभाजित दक्षिण एशिया का प्रामाणिक, स्रोत-आधारित ऐतिहासिक मानचित्र—जिसमें अरब, सल्तनत, मुगल, पुर्तगाली, ब्रिटिश, विभाजन व समकालीन कालखंडों के साथ संदर्भात्मक संतुलन अभिलेख एवं इतिहासकारों का विमर्श शामिल है।',
    bannerCtaStory: 'निर्देशित कथा आरंभ करें',
    bannerCtaHeritage: 'मंदिर विरासत',
    bannerCtaRoutes: 'एनिमेटेड मार्ग',
    statDualSourced: 'दोहरे-स्रोत अभिलेख',
    statSources: 'प्राथमिक व आधुनिक स्रोत',
    statMatrix: 'मैट्रिक्स',
    statGapAudit: 'अंतराल ऑडिट',
    statVerified: 'सत्यापित',
    statNoBlank: '0 रिक्त प्रकोष्ठ',
    yearSliderLabel: 'ऐतिहासिक समयरेखा एवं सीमा कालखंड',
    allYears: 'संपूर्ण कालखंड (700–2025 ई.)',
    upToYear: 'वर्ष तक संचयी:',
    filterToSliderYear: 'मानचित्र को स्लाइडर वर्ष तक सीमित करें',
    modeMarkers: 'चिह्न',
    modeHeatmap: 'सघनता',
    map2dAtlas: '2D मानचित्र',
    map3dRelief: '3D उच्चावच',
    ancientOn: 'प्राचीन: चालू',
    ancientOff: 'प्राचीन: बंद',
    routesOn: 'मार्ग: चालू',
    routesOff: 'मार्ग: बंद',
    boundariesOn: 'सीमाएँ: चालू',
    boundariesOff: 'सीमाएँ: बंद',
    routeFilterAll: 'सभी',
    routeFilterCampaigns: 'अभियान',
    routeFilterExodus: 'पलायन',
    flyoverButton: 'कथा यात्रा',
    flyoverExit: 'यात्रा बंद करें',
    flyoverPrev: 'पिछला',
    flyoverNext: 'अगला',
    flyoverPlay: 'स्वतः चलाएँ',
    flyoverPause: 'रोकें',
    flyoverInspect: 'पूर्ण विवरण खोलें',
    flyoverLabel: 'समन्वित यात्रा',
    keyLabel: 'कुंजी:',
    keyTargeted: 'हिंदू विशेष रूप से लक्षित',
    keyBroad: 'व्यापक भारतीय जनसंख्या',
    keyContextual: 'संदर्भात्मक अभिलेख',
    keyCampaign: 'अभियान मार्ग',
    keyExodus: 'पलायन / विस्थापन',
    keyUttarapatha: 'उत्तरापथ एवं सरस्वती',
    recordsSingular: 'अभिलेख',
    recordsPlural: 'अभिलेख',
    dragToPan: 'खिसकाने के लिए खींचें',
    labels3d: 'नाम',
    hint3d: 'घुमाने के लिए खींचें · ज़ूम हेतु स्क्रॉल करें',
    presetOverview: 'विहंगम',
    presetNw: 'उत्तर-पश्चिम दर्रे',
    presetGangetic: 'गंगा मैदान',
    presetDeccan: 'दक्कन',
    presetBengal: 'बंगाल',
    playSpread: 'प्रसार चलाएँ',
    pauseSpread: 'विराम दें',
    resetFilters: 'फ़िल्टर रीसेट करें',
    searchPlaceholder: 'घटना, स्थान, शासक या स्रोत खोजें...',
    showingRecords: 'प्रदर्शित',
    publishedRecords: 'प्रकाशित अभिलेख',
    includeContextual: 'संदर्भात्मक संतुलन अभिलेख शामिल करें (हिंदू शासक लूट एवं मंदिर संरक्षण)',
    noEventsMatch: 'चयनित फ़िल्टर से कोई प्रकाशित अभिलेख मेल नहीं खाता।',
    chronologicalIndex: 'कालानुक्रमिक अनुक्रमणिका',
    fullTable: 'संपूर्ण तालिका',
    copyLink: 'लिंक कॉपी करें',
    linkCopied: 'लिंक कॉपी हुआ',
    copyCitation: 'उद्धरण कॉपी करें',
    citationCopied: 'उद्धरण कॉपी हुआ',
    downloadMd: 'दस्तावेज़ .md',
    downloadJson: 'JSON',
    primarySources: 'प्राथमिक ऐतिहासिक स्रोत',
    modernSources: 'आधुनिक विद्वत् स्रोत',
    noPrimaryWarning: 'कोई प्राथमिक स्रोत सत्यापित नहीं — सार्वजनिक मानचित्र से प्रतिबंधित।',
    noModernWarning: 'कोई आधुनिक विद्वत् स्रोत सत्यापित नहीं — सार्वजनिक मानचित्र से प्रतिबंधित।',
    sourceCautionPrefix: 'स्रोत सावधानी:',
    sourceCaveatPrefix: 'टिप्पणी:',
    historiansDebate: 'इतिहासकारों का विमर्श एवं ऐतिहासिक संदर्भ',
    historicalSummary: 'ऐतिहासिक सारांश',
    casualtyRangeLabel: 'दस्तावेज़ीकृत हताहत / प्रभाव सीमा',
    scaleBasisLabel: 'आधार:',
    targetScopeLabel: 'लक्षित समुदाय वर्गीकरण',
    perpetratorLabel: 'उत्तरदायी शासक / संस्था / समूह',
    victimsLabel: 'पीड़ित / प्रभावित समुदाय',
    locationCoordsLabel: 'स्थान एवं निर्देशांक',
    dateUncertaintyLabel: 'तिथि सटीकता एवं अनिश्चितता',
    documentedFormsLabel: 'दस्तावेज़ीकृत स्वरूप',
    confidenceLabel: 'साक्ष्य विश्वसनीयता स्तर',
    relatedHeritageHeading: 'मंदिर विरासत एवं स्थापत्य संदर्भ',
    reviewedByLabel: 'समीक्षक:',
    lastUpdatedLabel: 'अंतिम अद्यतन:',
    closeLabel: 'बंद करें',
    boundaryNotice:
      '1947-पूर्व राजनीतिक सीमाएँ अनुमानित हैं (श्वार्ट्ज़बर्ग एटलस)। आधुनिक भारत की बाह्य सीमाएँ भारतीय सर्वेक्षण विभाग के आधिकारिक मानकों के अनुरूप हैं।',
    filterEraLabel: 'ऐतिहासिक कालखंड',
    filterRegionLabel: 'क्षेत्र (अविभाजित भारत)',
    filterTypeLabel: 'घटना स्वरूप / प्रकार',
    filterActorLabel: 'शासक / संस्था श्रेणी',
    filterConfidenceLabel: 'स्रोत विश्वसनीयता',
    filterScopeLabel: 'लक्षित समुदाय टैग',
    allEras: 'सभी कालखंड (700–2025)',
    allRegions: 'सभी क्षेत्र',
    allForms: 'सभी स्वरूप',
    allActors: 'सभी श्रेणियाँ',
    allConfidence: 'सभी विश्वसनीयता स्तर',
    allScopes: 'सभी लक्षित श्रेणियाँ',
    footerTitle: 'शताब्दियों के पार भारत (700 ई. – वर्तमान)',
    footerNote:
      'संयमित एवं दोहरे-स्रोत पर आधारित ऐतिहासिक दस्तावेज़ीकरण। प्रत्येक अभिलेख विशिष्ट ऐतिहासिक शासकों, सेनाओं या संस्थाओं की पहचान करता है—वर्तमान समुदायों की नहीं। आधुनिक भारत की बाह्य सीमाएँ भारतीय सर्वेक्षण विभाग के अनुरूप हैं।',
    footerCompleteness: 'पूर्णता इंजन',
    footerMethodology: 'शोध विधि एवं शुद्धिपत्र',
    footerContribute: 'अभिलेख जोड़ें',
    scopeLabelShort: 'श्रेणी:',
    scaleLabelShort: 'सीमा:',
    confidenceLabelShort: 'विश्वसनीयता:',
    sourceLabelShort: 'स्रोत:',
    localSavedNotice: 'ब्राउज़र में स्थानीय परिवर्तन सहेजे गए',
    resetLocalChanges: 'स्थानीय परिवर्तन रीसेट करें',
    submitModalEyebrow: 'असत्यापित-अवरोध प्रस्तुति नियम',
    submitModalTitle: 'नया ऐतिहासिक अभिलेख जोड़ें',
    submitBtn: 'सत्यापित करें और स्थानीय रूप से सहेजें',
    cancelBtn: 'रद्द करें',
    doneBtn: 'पूर्ण',
    localDraftSavedHint: 'आपके ब्राउज़र में स्थानीय रूप से सहेजा गया ताकि रिफ़्रेश के बाद भी ड्राफ्ट सुरक्षित रहें।',
  },
};
