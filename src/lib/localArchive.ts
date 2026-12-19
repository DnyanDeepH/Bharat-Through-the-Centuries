import type { HistoricalEvent } from '../types/archive';
import { evaluatePublishGate, validateEventRecord } from './schema';

export const LOCAL_ARCHIVE_STORAGE_KEY = 'bharat_atlas_local_state_v1';

export interface LocalArchiveState {
  submittedEvents: HistoricalEvent[];
  promotedIds: string[];
}

const EMPTY_STATE: LocalArchiveState = {
  submittedEvents: [],
  promotedIds: [],
};

export function loadLocalArchiveState(): LocalArchiveState {
  if (typeof window === 'undefined') return EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(LOCAL_ARCHIVE_STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    const parsed = JSON.parse(raw) as Partial<LocalArchiveState>;
    const submittedEvents = Array.isArray(parsed.submittedEvents)
      ? parsed.submittedEvents.filter((item) => validateEventRecord(item).success)
      : [];
    const promotedIds = Array.isArray(parsed.promotedIds)
      ? parsed.promotedIds.filter((id): id is string => typeof id === 'string')
      : [];
    return { submittedEvents, promotedIds };
  } catch {
    return EMPTY_STATE;
  }
}

export function saveLocalArchiveState(state: LocalArchiveState): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(LOCAL_ARCHIVE_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearLocalArchiveState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LOCAL_ARCHIVE_STORAGE_KEY);
  } catch {
    // Ignore storage access errors in private browsing / restricted iframe
  }
}

export function mergeArchiveEvents(
  baseEvents: HistoricalEvent[],
  localState: LocalArchiveState
): HistoricalEvent[] {
  const baseIds = new Set(baseEvents.map((e) => e.id));
  const promotedSet = new Set(localState.promotedIds);

  const uniqueSubmitted = localState.submittedEvents.filter((ev) => !baseIds.has(ev.id));
  const combined = [...uniqueSubmitted, ...baseEvents];

  return combined.map((ev) => {
    if (!promotedSet.has(ev.id)) return ev;
    const gate = evaluatePublishGate(ev);
    if (!gate.allowed) return ev;
    return {
      ...ev,
      status: 'published',
      reviewer: 'Local Editorial CMS Promotion — Dual-Source Verified',
      last_updated: ev.last_updated,
    };
  });
}

export function countLocalChanges(state: LocalArchiveState): number {
  return state.submittedEvents.length + state.promotedIds.length;
}
