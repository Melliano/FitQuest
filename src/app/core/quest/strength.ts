/**
 * Strength maths: estimated 1-rep maxes, bests and the next-weight hint. Like the points rules,
 * everything is worked out from the saved sets, so nothing here is ever stored.
 */
import type { Exercise, LiftSet, QuestData } from '@core/models/quest.models';
import type {
  DatedBest,
  ExerciseBests,
  ExerciseSession,
  NextWeightHint,
} from '@core/models/strength.models';
import type { IsoDate } from '@shared/models/iso-date.models';

/** Sets of more reps than this say too little about a 1-rep max to count. */
export const MAX_REPS_FOR_ESTIMATE = 12;

const BEST_FOR_THREE = 3;
const BEST_FOR_FIVE = 5;
const BEST_FOR_EIGHT = 8;

/** The rep counts the "best for N reps" figures are kept for. */
export const REP_BESTS = [BEST_FOR_THREE, BEST_FOR_FIVE, BEST_FOR_EIGHT] as const;

/** Epley's formula: kg × (1 + reps ÷ 30). */
const EPLEY_REPS = 30;
const TENTHS = 10;
const HUNDREDTHS = 100;

function roundTo(value: number, steps: number): number {
  return Math.round(value * steps) / steps;
}

/** Epley: kg × (1 + reps ÷ 30). A single is the weight itself; over 12 reps there's no estimate. */
export function estimateOneRepMax(kg: number, reps: number): number {
  if (reps < 1 || reps > MAX_REPS_FOR_ESTIMATE || kg <= 0) {
    return 0;
  }
  return reps === 1 ? kg : roundTo(kg * (1 + reps / EPLEY_REPS), TENTHS);
}

function bestOneRepMax(sets: readonly LiftSet[]): number {
  return Math.max(0, ...sets.map((s) => estimateOneRepMax(s.kg, s.reps)));
}

interface DatedSet extends LiftSet {
  readonly date: IsoDate;
}

/** Every session that has sets of `exerciseId`, oldest first. */
export function exerciseSessions(
  data: QuestData,
  exerciseId: Exercise['id'],
): readonly ExerciseSession[] {
  const sets: readonly DatedSet[] = data.workouts.flatMap((w) =>
    w.kind === 'lift'
      ? w.sets.filter((s) => s.exerciseId === exerciseId).map((s) => ({ ...s, date: w.date }))
      : [],
  );
  const dates = [...new Set(sets.map((s) => s.date))].sort();
  return dates.map((date) => {
    const ofDay = sets
      .filter((s) => s.date === date)
      .map(({ exerciseId: id, kg, reps }) => ({ exerciseId: id, kg, reps }));
    return {
      date,
      sets: ofDay,
      bestOneRepMax: bestOneRepMax(ofDay),
      mostReps: Math.max(0, ...ofDay.map((s) => s.reps)),
    };
  });
}

/** The first of the sets with the highest `score`, or undefined when none scores above 0. */
function top<T>(items: readonly T[], score: (item: T) => number): T | undefined {
  return items.reduce<T | undefined>(
    (best, item) =>
      score(item) > 0 && (best === undefined || score(item) > score(best)) ? item : best,
    undefined,
  );
}

function dated({ kg, reps, date }: DatedSet): DatedBest {
  return { kg, reps, date };
}

export function exerciseBests(sessions: readonly ExerciseSession[]): ExerciseBests {
  const sets: readonly DatedSet[] = sessions.flatMap((s) =>
    s.sets.map((set) => ({ ...set, date: s.date })),
  );
  const oneRepMax = top(sets, (s) => estimateOneRepMax(s.kg, s.reps));
  // Heavier wins; at the same weight, more reps wins.
  const heaviest = top(sets, (s) => s.kg + s.reps / HUNDREDTHS);
  const mostReps = top(sets, (s) => s.reps);
  return {
    oneRepMax: oneRepMax && {
      ...dated(oneRepMax),
      estimate: estimateOneRepMax(oneRepMax.kg, oneRepMax.reps),
    },
    heaviest: heaviest && heaviest.kg > 0 ? dated(heaviest) : undefined,
    mostReps: mostReps && { reps: mostReps.reps, date: mostReps.date },
    forReps: REP_BESTS.map((reps) => {
      const best = top(
        sets.filter((s) => s.reps >= reps),
        (s) => s.kg,
      );
      return { reps, best: best && dated(best) };
    }),
  };
}

/**
 * What to try next: if every target set hit the target reps last time, add the exercise's step to
 * the heaviest weight; if not, repeat it. Bodyweight exercises aim for one more rep instead.
 */
export function nextWeightHint(
  exercise: Exercise,
  last: ExerciseSession | undefined,
): NextWeightHint {
  if (last === undefined) {
    return { kind: 'first-time' };
  }
  if (exercise.trackBy === 'reps') {
    return { kind: 'more-reps', lastReps: last.mostReps };
  }
  const lastKg = Math.max(...last.sets.map((s) => s.kg));
  const topSets = last.sets.filter((s) => s.kg === lastKg);
  const hitTarget =
    topSets.length >= exercise.targetSets && topSets.every((s) => s.reps >= exercise.targetReps);
  return hitTarget
    ? { kind: 'add', kg: roundTo(lastKg + exercise.stepKg, HUNDREDTHS), lastKg }
    : { kind: 'repeat', kg: lastKg };
}

/**
 * The exercises in which `day` set a new best: a higher estimated 1-rep max than any earlier day
 * (or, for bodyweight ones, more reps in a set). A first-ever session is not a new best.
 */
export function newBestsOn(data: QuestData, day: IsoDate): readonly Exercise['id'][] {
  return data.exercises.flatMap((exercise) => {
    const sessions = exerciseSessions(data, exercise.id);
    const today = sessions.find((s) => s.date === day);
    const before = sessions.filter((s) => s.date < day);
    if (today === undefined || before.length === 0) {
      return [];
    }
    const score = (s: ExerciseSession): number =>
      exercise.trackBy === 'reps' ? s.mostReps : s.bestOneRepMax;
    return score(today) > Math.max(...before.map(score)) ? [exercise.id] : [];
  });
}
