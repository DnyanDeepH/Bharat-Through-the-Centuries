import { z } from 'zod';
import type { EventStatus, HistoricalEvent } from '../types/archive';

const SourceCitationSchema = z.object({
  source_id: z.string().min(1, 'Source identifier is required'),
  citation: z.string().min(5, 'Specific source citation is required'),
  note: z.string().optional(),
});

const HistorianPositionSchema = z.object({
  historian: z.string().min(2),
  work: z.string().min(2),
  position: z.string().min(10),
});

export const HistoricalEventSchema = z
  .object({
    id: z.string().min(3).regex(/^[a-z0-9-]+$/, 'ID must be lowercase kebab-case'),
    title: z.string().min(5, 'Title must be at least 5 characters'),
    title_hi: z.string().min(2),
    date_start: z.number().int().min(600).max(2026),
    date_end: z.number().int().min(600).max(2026),
    date_display: z.string().min(3),
    date_uncertainty: z.string().min(3),
    place: z.string().min(2),
    lat: z.number().min(5).max(40),
    lng: z.number().min(60).max(100),
    era: z.string().min(2),
    region: z.string().min(2),
    type: z.array(z.string()).min(1, 'At least one event type is required'),
    target_scope: z.enum([
      'Hindus specifically targeted',
      'Indians broadly (Hindus among victims)',
      'Contextual historical record',
    ]),
    perpetrator: z.string().min(5, 'Specify historical ruler, army, institution, or mob'),
    perpetrator_category: z.string().min(2),
    victims: z.string().min(5),
    casualty_range: z
      .object({
        low: z.number().int().min(0),
        high: z.number().int().min(0),
        basis: z.string().min(10, 'Provide explicit documentary basis for casualty range'),
      })
      .refine((data) => data.low <= data.high, {
        message: 'Casualty low bound cannot exceed high bound',
      }),
    summary: z.string().min(25, 'Summary must provide sober, factual historical context'),
    summary_hi: z.string().min(2),
    confidence: z.enum(['well-documented', 'disputed', 'traditional account']),
    primary_sources: z.array(SourceCitationSchema),
    modern_sources: z.array(SourceCitationSchema),
    debate_note: z.string().min(5),
    historians_positions: z.array(HistorianPositionSchema).optional(),
    status: z.enum(['draft', 'reviewed', 'published', 'unverified']),
    reviewer: z.string().min(2),
    last_updated: z.string().min(8),
    is_contextual: z.boolean().optional(),
  })
  .refine((ev) => ev.date_start <= ev.date_end, {
    message: 'Start year cannot be after end year',
    path: ['date_end'],
  })
  .refine(
    (ev) => {
      if (ev.status === 'published') {
        return ev.primary_sources.length >= 1 && ev.modern_sources.length >= 1;
      }
      return true;
    },
    {
      message:
        'Anti-Hallucination Rule: Published events require at least one primary source AND one modern scholarly source.',
      path: ['status'],
    }
  );

export interface PublishGateResult {
  allowed: boolean;
  reasons: string[];
  enforcedStatus: EventStatus;
}

/**
 * Evaluates whether a record satisfies Anti-Hallucination Rules for public display.
 * No source => strictly forced to "unverified" and hidden from the public map.
 */
export function evaluatePublishGate(event: HistoricalEvent): PublishGateResult {
  const reasons: string[] = [];

  if (!event.primary_sources || event.primary_sources.length === 0) {
    reasons.push('Missing at least one primary historical source citation.');
  }
  if (!event.modern_sources || event.modern_sources.length === 0) {
    reasons.push('Missing at least one modern scholarly source citation.');
  }
  if (event.casualty_range.low > event.casualty_range.high) {
    reasons.push('Casualty range low bound exceeds high bound.');
  }
  if (!event.casualty_range.basis || event.casualty_range.basis.trim().length < 10) {
    reasons.push('Casualty range lacks documented evidentiary basis.');
  }

  const generalizedPatterns = [/^muslims$/i, /^christians$/i, /^british people$/i, /^all /i];
  if (generalizedPatterns.some((re) => re.test(event.perpetrator.trim()))) {
    reasons.push(
      'Perpetrator must identify a specific ruler, army, institution, or mob—never an entire community.'
    );
  }

  if (reasons.length > 0) {
    return {
      allowed: false,
      reasons,
      enforcedStatus: 'unverified',
    };
  }

  return {
    allowed: true,
    reasons: [],
    enforcedStatus: event.status === 'unverified' ? 'draft' : event.status,
  };
}

export function validateEventRecord(raw: unknown) {
  return HistoricalEventSchema.safeParse(raw);
}
