import type { Exercise, QuestData } from '@core/models/quest.models';
import type { ExerciseSession } from '@core/models/strength.models';
import { activeExercises } from '@core/quest/exercises';
import { exerciseDetail, liftLabel } from '@core/quest/labels';
import { exerciseBests, exerciseSessions, newBestsOn } from '@core/quest/strength';
import type { IsoDate } from '@shared/models/iso-date.models';
import type { LiftUnit } from '@shared/models/units.models';
import { addDays } from '@shared/util/dates';
import { formatLift } from '@shared/util/units';
import type { LiftRowVm, LiftsFilter, LiftsVm } from './lifts.models';

/** The trend compares today's best with the best from before this many days ago. */
const TREND_DAYS = 56;
const TREND_WEEKS = 8;
/** A best set this recently still gets its "New best" badge. */
const NEW_BEST_DAYS = 7;
/** Changes smaller than this read as "Level". */
const LEVEL = 0.1;

const BIG_THREE = ['exercise-bench-press', 'exercise-back-squat', 'exercise-deadlift'] as const;

/** What a session's best is measured by: the heaviest weight lifted, or most reps for bodyweight. */
function score(exercise: Exercise, session: ExerciseSession): number {
  return exercise.trackBy === 'reps'
    ? session.mostReps
    : Math.max(0, ...session.sets.map((s) => s.kg));
}

/** "60 kg × 8": the heaviest set (more reps wins at the same weight), or "14 reps". */
function bestSet(exercise: Exercise, sessions: readonly ExerciseSession[], unit: LiftUnit): string {
  const bests = exerciseBests(sessions);
  if (exercise.trackBy === 'reps') {
    return bests.mostReps ? `${bests.mostReps.reps} reps` : '–';
  }
  return bests.heaviest ? `${formatLift(bests.heaviest.kg, unit)} × ${bests.heaviest.reps}` : '–';
}

function amount(exercise: Exercise, value: number, unit: LiftUnit): string {
  return exercise.trackBy === 'reps' ? `${value} reps` : formatLift(value, unit);
}

function toRow(data: QuestData, exercise: Exercise, today: IsoDate, unit: LiftUnit): LiftRowVm {
  const sessions = exerciseSessions(data, exercise.id);
  const best = Math.max(0, ...sessions.map((s) => score(exercise, s)));
  const before = sessions.filter((s) => s.date < addDays(today, -TREND_DAYS));
  const then = Math.max(0, ...before.map((s) => score(exercise, s)));
  const change = best - then;
  const last = sessions.at(-1);
  return {
    id: exercise.id,
    name: exercise.name,
    detail: exerciseDetail(exercise),
    best: bestSet(exercise, sessions, unit),
    trend:
      before.length === 0
        ? undefined
        : Math.abs(change) < LEVEL
          ? 'Level'
          : `${change > 0 ? '▲' : '▼'} ${amount(exercise, Math.abs(change), unit)} in ${TREND_WEEKS} weeks`,
    trendTone:
      before.length === 0 || Math.abs(change) < LEVEL ? 'flat' : change > 0 ? 'up' : 'down',
    isNewBest:
      last !== undefined &&
      last.date > addDays(today, -NEW_BEST_DAYS) &&
      newBestsOn(data, last.date).includes(exercise.id),
  };
}

function bigThree(data: QuestData, unit: LiftUnit): LiftsVm['bigThree'] {
  const bests = BIG_THREE.map((id) => {
    const exercise = data.exercises.find((e) => e.id === id);
    const best = exercise && exerciseBests(exerciseSessions(data, exercise.id)).oneRepMax?.estimate;
    return exercise && best !== undefined ? { name: exercise.name, best } : undefined;
  });
  const found = bests.filter((b) => b !== undefined);
  if (found.length < BIG_THREE.length) {
    return undefined;
  }
  return {
    total: formatLift(
      found.reduce((total, b) => total + b.best, 0),
      unit,
    ),
    parts: found.map((b) => `${b.name} ${formatLift(b.best, unit)}`).join(' · '),
  };
}

export function toLiftsVm(data: QuestData, filter: LiftsFilter, today: IsoDate): LiftsVm {
  const unit = data.settings.units.lifts;
  const exercises = activeExercises(data, filter === 'all' ? undefined : filter);
  const count = `${exercises.length} ${exercises.length === 1 ? 'exercise' : 'exercises'}`;
  return {
    bigThree: bigThree(data, unit),
    heading: filter === 'all' ? `All · ${count}` : `${liftLabel(filter)} · ${count}`,
    rows: exercises.map((e) => toRow(data, e, today, unit)),
  };
}

export function parseLiftsFilter(value: string | undefined): LiftsFilter {
  switch (value) {
    case 'chest-triceps':
    case 'back-biceps':
    case 'shoulders-legs':
    case 'all':
      return value;
    case undefined:
    default:
      return 'chest-triceps';
  }
}
