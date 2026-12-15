// Test data builders for FitQuest's domain (docs/testing.md §5).
import type {
  CalorieDay,
  EntryId,
  LiftInProgress,
  LiftSession,
  LiftSet,
  PlannedRunWeek,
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

/** The same data, shown in stones, pounds and miles. */
export function inImperial(data: QuestData): QuestData {
  return {
    ...data,
    settings: { ...data.settings, units: { bodyWeight: 'st', lifts: 'lb', distance: 'mi' } },
  };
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

export function aLift(
  date: string,
  session: LiftSession = 'chest-triceps',
  sets: readonly LiftSet[] = [],
): Workout {
  return { id: id(), kind: 'lift', date: day(date), session, effort: 'steady', sets };
}

/** A set of `reps` at `kg` of the exercise with id `exercise` (a starter one by default). */
export function aSet(kg: number, reps: number, exercise = 'exercise-bench-press'): LiftSet {
  return { exerciseId: toEntryId(exercise), kg, reps };
}

/** Run distances planned for the week starting Monday `weekOf`, in km, in run order. */
export function aRunWeek(weekOf: string, ...km: readonly number[]): PlannedRunWeek {
  return { weekOf: day(weekOf), km };
}

export function calories(date: string, kcal = 1600): CalorieDay {
  return { date: day(date), kcal };
}

export function weighIn(date: string, kg: number): WeighIn {
  return { date: day(date), kg };
}

/**
 * A lift day being logged on `date`: bench press with `ticked` of its 3 sets ticked at 70 kg × 8,
 * and the rest typed but not ticked.
 */
export function aLiftInProgress(
  date: string,
  ticked = 1,
  session: LiftSession = 'chest-triceps',
): LiftInProgress {
  return {
    date: day(date),
    session,
    effort: 'steady',
    exercises: [
      {
        exerciseId: toEntryId('exercise-bench-press'),
        sets: [0, 1, 2].map((i) => ({ kg: 70, reps: 8, isDone: i < ticked })),
      },
    ],
  };
}
