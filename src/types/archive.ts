export type Language = 'en' | 'hi';

export type ConfidenceLevel = 'well-documented' | 'disputed' | 'traditional account';

export type EventStatus = 'draft' | 'reviewed' | 'published' | 'unverified';

export type TargetScope =
  | 'Hindus specifically targeted'
  | 'Indians broadly (Hindus among victims)'
  | 'Contextual historical record';

export type EventTypeId =
  | 'massacre'
  | 'temple_destruction'
  | 'forced_conversion'
  | 'enslavement'
  | 'jizya_tax'
  | 'exodus'
  | 'abduction'
  | 'riot'
  | 'state_discrimination'
  | 'blasphemy_violence'
  | 'famine_policy'
  | 'forced_labour_indenture'
  | 'revolt_suppression'
  | 'contextual_hindu_ruler'
  | 'contextual_protection';

export type PerpetratorCategory =
  | 'arab_ghaznavid'
  | 'sultanate'
  | 'mughal'
  | 'afghan_persian'
  | 'portuguese_colonial'
  | 'british_eic'
  | 'british_crown'
  | 'regional_or_mob'
  | 'modern_state_or_militant'
  | 'hindu_ruler_contextual';

export type RegionId =
  | 'gandhara_afghanistan'
  | 'sindh'
  | 'punjab'
  | 'kashmir'
  | 'himalaya'
  | 'rajputana'
  | 'gujarat'
  | 'malwa'
  | 'gangetic_plain'
  | 'bengal'
  | 'assam'
  | 'odisha'
  | 'deccan'
  | 'karnataka'
  | 'tamil_nadu'
  | 'kerala'
  | 'goa'
  | 'pakistan_post_1947'
  | 'bangladesh_post_1947';

export interface CasualtyRange {
  low: number;
  high: number;
  basis: string;
}

export interface SourceCitation {
  source_id: string;
  citation: string;
  note?: string;
}

export interface HistorianPosition {
  historian: string;
  work: string;
  position: string;
}

export interface HistoricalEvent {
  id: string;
  title: string;
  title_hi: string;
  date_start: number;
  date_end: number;
  date_display: string;
  date_uncertainty: string;
  place: string;
  lat: number;
  lng: number;
  era: string;
  region: RegionId;
  type: EventTypeId[];
  target_scope: TargetScope;
  perpetrator: string;
  perpetrator_category: PerpetratorCategory;
  victims: string;
  casualty_range: CasualtyRange;
  summary: string;
  summary_hi: string;
  confidence: ConfidenceLevel;
  primary_sources: SourceCitation[];
  modern_sources: SourceCitation[];
  debate_note: string;
  historians_positions?: HistorianPosition[];
  status: EventStatus;
  reviewer: string;
  last_updated: string;
  is_contextual?: boolean;
}

export interface HistoricalEra {
  id: string;
  name: string;
  name_hi: string;
  start_year: number;
  end_year: number;
  boundary_layer_id: string;
  summary: string;
  summary_hi: string;
  key_dynamics: string[];
}

export type SourceReliability =
  | 'contemporary_chronicle'
  | 'partly_legendary'
  | 'archival_official'
  | 'epigraphic'
  | 'modern_scholarship'
  | 'commission_report'
  | 'human_rights_report';

export interface SourceEntry {
  id: string;
  title: string;
  author: string;
  period_or_year: string;
  category: 'primary' | 'modern';
  reliability: SourceReliability;
  reliability_note: string;
  caveats?: string;
  regions_covered: RegionId[];
}

export interface GapAuditItem {
  id: string;
  era: string;
  expected_event_name: string;
  expected_year: string;
  matched_event_ids: string[];
  notes: string;
}

export interface PossibleOmission {
  id: string;
  era: string;
  region: RegionId;
  title: string;
  period: string;
  reason_flagged: string;
  candidate_sources: string;
}

export interface FilterState {
  era: string;
  region: string;
  type: string;
  perpetratorCategory: string;
  confidence: string;
  targetScope: string;
  search: string;
  includeContextual: boolean;
  yearCeiling: number;
  filterByYear: boolean;
}

export interface MatrixCell {
  era: string;
  region: RegionId;
  eventType: EventTypeId;
  status: 'filled' | 'no_source_found';
  eventIds: string[];
}
