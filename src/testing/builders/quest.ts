// Test data builders for FitQuest's domain (docs/testing.md §5).
import type {
  CalorieDay,
  EntryId,
  LiftSession,
  QuestData,
  WeighIn,
  Workout,
} from '@core/models/quest.models';
import { emptyQuest, toEntryId } from '@core/quest/defaults';
import type { IsoDate } from '@shared/models/iso-date.models';
import { parseIsoDate } from '@shared/util/dates';

/** A day from a `yyyy-mm-dd` literal. Throws on a typo so tests fail loudly. */
export function day(value: string): IsoDate {
  const parsed = parseIsoDate(value);
  if (parsed === undefined) {
    throw new Error(`Not a date: ${value}`);
  }
  return parsed;
}

let nextId = 0;
function id(): EntryId {
  nextId += 1;
  return toEntryId(`entry-${nextId}`);
}

/** Saturday 12 December 2026: a run day in the default plan. */
export const TODAY = day('2026-12-12');

export function aQuest(overrides: Partial<QuestData> = {}): QuestData {
  return { ...emptyQuest(), ...overrides };
}

export function aRun(date: string, distanceKm = 5.2, durationSeconds = 1900): Workout {
  return {
    id: id(),
    kind: 'cardio',
    activity: 'run',
    date: day(date),
    distanceKm,
    durationSeconds,
    effort: 'steady',
  };
}

export function aLift(date: string, session: LiftSession = 'chest-triceps'): Workout {
  return { id: id(), kind: 'lift', date: day(date), session, effort: 'steady' };
}

export function calories(date: string, kcal = 1600): CalorieDay {
  return { date: day(date), kcal };
}

export function weighIn(date: string, kg: number): WeighIn {
  return { date: day(date), kg };
}
