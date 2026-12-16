// Test data builders for FitQuest's domain (docs/testing.md §5).
import type {
  ActivityId,
  CalorieDay,
  PlanDay,
  EntryId,
  LiftInProgress,
  LiftSession,
  LiftSet,
  PlannedRunWeek,
  QuestData,
  WeighIn,
  Workout,
  WeekPlan,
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

/** A plan day of these sessions: `planDay('run', 'yoga')`; `planDay()` is a rest day. */
export function planDay(...activities: readonly ActivityId[]): PlanDay {
  return activities.map((activity) => ({ activity }));
}

/** The default plan with some days changed: `withPlan(data, { sat: planDay() })`. */
export function withPlan(data: QuestData, days: Partial<WeekPlan>): QuestData {
  return { ...data, settings: { ...data.settings, plan: { ...data.settings.plan, ...days } } };
}

/** A timed session (yoga by default) of `minutes` on `date`. */
export function aTimed(
  date: string,
  activity: Extract<Workout, { kind: 'timed' }>['activity'] = 'yoga',
  minutes = 30,
): Workout {
  return { id: id(), kind: 'timed', date: day(date), activity, minutes, effort: 'steady' };
}

/** Cardio other than a run: a walk of `distanceKm` by default. */
export function aCardio(
  date: string,
  activity: Extract<Workout, { kind: 'cardio' }>['activity'] = 'walk',
  distanceKm = 5,
): Workout {
  return {
    id: id(),
    kind: 'cardio',
    activity,
    date: day(date),
    distanceKm,
    durationSeconds: 3000,
    effort: 'steady',
  };
}
