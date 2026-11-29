import type {
  ConfidenceLevel,
  EventTypeId,
  PerpetratorCategory,
  RegionId,
  TargetScope,
} from '../types/archive';

export interface LabelMeta {
  en: string;
  hi: string;
}

export const REGIONS: { id: RegionId; en: string; hi: string }[] = [
  { id: 'gandhara_afghanistan', en: 'Gandhara / Afghanistan', hi: 'गांधार / अफ़ग़ानिस्तान' },
  { id: 'sindh', en: 'Sindh', hi: 'सिंध' },
  { id: 'punjab', en: 'Punjab', hi: 'पंजाब' },
  { id: 'kashmir', en: 'Kashmir', hi: 'कश्मीर' },
  { id: 'himalaya', en: 'Himalaya', hi: 'हिमालय' },
  { id: 'rajputana', en: 'Rajputana', hi: 'राजपूताना' },
  { id: 'gujarat', en: 'Gujarat', hi: 'गुजरात' },
  { id: 'malwa', en: 'Malwa', hi: 'मालवा' },
  { id: 'gangetic_plain', en: 'Gangetic Plain', hi: 'गंगा का मैदान' },
  { id: 'bengal', en: 'Bengal', hi: 'बंगाल' },
  { id: 'assam', en: 'Assam', hi: 'असम' },
  { id: 'odisha', en: 'Odisha', hi: 'ओडिशा' },
  { id: 'deccan', en: 'Deccan', hi: 'दक्कन' },
  { id: 'karnataka', en: 'Karnataka', hi: 'कर्नाटक' },
  { id: 'tamil_nadu', en: 'Tamil Nadu', hi: 'तमिलनाडु' },
  { id: 'kerala', en: 'Kerala', hi: 'केरल' },
  { id: 'goa', en: 'Goa', hi: 'गोवा' },
  { id: 'pakistan_post_1947', en: 'Pakistan (Post-1947)', hi: 'पाकिस्तान (1947 पश्चात)' },
  { id: 'bangladesh_post_1947', en: 'Bangladesh (Post-1947)', hi: 'बांग्लादेश (1947 पश्चात)' },
];

export const CORE_EVENT_TYPES: { id: EventTypeId; en: string; hi: string }[] = [
  { id: 'massacre', en: 'Massacre', hi: 'नरसंहार' },
  { id: 'temple_destruction', en: 'Temple Destruction / Desecration', hi: 'मंदिर ध्वंस / अपवित्रीकरण' },
  { id: 'forced_conversion', en: 'Forced Conversion', hi: 'बलपूर्वक धर्मांतरण' },
  { id: 'enslavement', en: 'Enslavement', hi: 'दास प्रथा / बंदीकरण' },
  { id: 'jizya_tax', en: 'Jizya / Pilgrim Tax', hi: 'जज़िया / तीर्थयात्रा कर' },
  { id: 'exodus', en: 'Exodus / Displacement', hi: 'पलायन / विस्थापन' },
  { id: 'abduction', en: 'Abduction', hi: 'अपहरण' },
  { id: 'riot', en: 'Communal Riot / Pogrom', hi: 'सांप्रदायिक दंगा' },
  { id: 'state_discrimination', en: 'State Discrimination / Endowment Seizure', hi: 'राजकीय भेदभाव / निधि अधिग्रहण' },
  { id: 'blasphemy_violence', en: 'Blasphemy-Law Violence', hi: 'ईशनिंदा-कानून हिंसा' },
  { id: 'famine_policy', en: 'Famine & Policy-Driven Deaths', hi: 'अकाल एवं नीति-जनित मृत्यु' },
  { id: 'forced_labour_indenture', en: 'Forced Labour & Indenture', hi: 'बंधुआ श्रम एवं गिरमिटिया' },
  { id: 'revolt_suppression', en: 'Suppression of Revolts', hi: 'विद्रोह दमन' },
];

export const ALL_EVENT_TYPES: { id: EventTypeId; en: string; hi: string }[] = [
  ...CORE_EVENT_TYPES,
  { id: 'contextual_hindu_ruler', en: 'Contextual: Hindu Ruler Spoliation', hi: 'संदर्भ: हिंदू शासक द्वारा लूट' },
  { id: 'contextual_protection', en: 'Contextual: Temple Protection / Grants', hi: 'संदर्भ: मंदिर संरक्षण / अनुदान' },
];

export const PERPETRATOR_CATEGORIES: { id: PerpetratorCategory; en: string; hi: string }[] = [
  { id: 'arab_ghaznavid', en: 'Arab & Ghaznavid Rulers/Armies', hi: 'अरब एवं गजनवी शासक/सेनाएँ' },
  { id: 'sultanate', en: 'Delhi & Regional Sultanates', hi: 'दिल्ली एवं क्षेत्रीय सल्तनतें' },
  { id: 'mughal', en: 'Mughal Imperial Authorities', hi: 'मुगल राजकीय सत्ता' },
  { id: 'afghan_persian', en: 'Timurid, Persian & Afghan Invaders', hi: 'तैमूरी, फ़ारसी व अफ़ग़ान आक्रमणकारी' },
  { id: 'portuguese_colonial', en: 'Portuguese Colonial & Goa Inquisition', hi: 'पुर्तगाली शासन व गोवा इन्क्विजिशन' },
  { id: 'british_eic', en: 'British East India Company (1757–1857)', hi: 'ब्रिटिश ईस्ट इंडिया कंपनी' },
  { id: 'british_crown', en: 'British Crown Administration (1858–1947)', hi: 'ब्रिटिश क्राउन प्रशासन' },
  { id: 'regional_or_mob', en: 'Regional Militias / Communal Mobs', hi: 'क्षेत्रीय मिलिशिया / सांप्रदायिक भीड़' },
  { id: 'modern_state_or_militant', en: 'Modern State Forces / Militant Groups', hi: 'आधुनिक राज्य बल / उग्रवादी समूह' },
  { id: 'hindu_ruler_contextual', en: 'Contextual: Hindu Dynasty Ruler', hi: 'संदर्भ: हिंदू राजवंश शासक' },
];

export const CONFIDENCE_LABELS: Record<ConfidenceLevel, LabelMeta> = {
  'well-documented': { en: 'Well-documented', hi: 'सुस्थापित अभिलेख' },
  disputed: { en: 'Disputed / Contested', hi: 'विवादित / चर्चित' },
  'traditional account': { en: 'Traditional account', hi: 'पारंपरिक वृत्तांत' },
};

export const TARGET_SCOPE_LABELS: Record<TargetScope, LabelMeta> = {
  'Hindus specifically targeted': {
    en: 'Hindus specifically targeted',
    hi: 'हिंदू विशेष रूप से लक्षित',
  },
  'Indians broadly (Hindus among victims)': {
    en: 'Indians broadly (Hindus among victims)',
    hi: 'व्यापक भारतीय (पीड़ितों में हिंदू सम्मिलित)',
  },
  'Contextual historical record': {
    en: 'Contextual historical record',
    hi: 'संदर्भात्मक ऐतिहासिक अभिलेख',
  },
};

export function getRegionLabel(id: RegionId, lang: 'en' | 'hi' = 'en'): string {
  const found = REGIONS.find((r) => r.id === id);
  return found ? found[lang] : id;
}

export function getEventTypeLabel(id: EventTypeId, lang: 'en' | 'hi' = 'en'): string {
  const found = ALL_EVENT_TYPES.find((t) => t.id === id);
  return found ? found[lang] : id;
}

export function getPerpetratorCategoryLabel(
  id: PerpetratorCategory,
  lang: 'en' | 'hi' = 'en'
): string {
  const found = PERPETRATOR_CATEGORIES.find((p) => p.id === id);
  return found ? found[lang] : id;
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('en-IN').format(n);
}

export function formatCasualtyRange(low: number, high: number): string {
  if (low === 0 && high === 0) return 'Institutional / Non-lethal policy record';
  if (low === high) return `${formatNumber(low)} documented`;
  return `${formatNumber(low)} – ${formatNumber(high)}`;
}

/**
 * Logarithmic marker radius (px) proportional to documented scale,
 * ensuring institutional/contextual events remain clearly clickable.
 */
export function getMarkerRadius(high: number, isContextual?: boolean): number {
  if (isContextual) return 7;
  if (high <= 0) return 6;
  const logVal = Math.log10(Math.max(10, high));
  // Range ~ 6px (10–100) up to 19px (10,000,000)
  return Math.max(6, Math.min(19, Math.round((logVal - 0.5) * 2.75)));
}
