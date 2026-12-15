import type {
  Effort,
  Exercise,
  LiftInProgress,
  LiftSession,
  LiftSet,
  QuestData,
} from '@core/models/quest.models';
import type { IsoDate } from '@shared/models/iso-date.models';
import { activeExercises } from '@core/quest/exercises';
import { exerciseDetail, liftLabel } from '@core/quest/labels';
import {
  estimateOneRepMax,
  exerciseBests,
  exerciseSessions,
  nextWeightHint,
} from '@core/quest/strength';
import type { LiftUnit } from '@shared/models/units.models';
import { assertNever } from '@shared/util/assert-never';
import { formatLift, liftFromUnit, liftToUnit } from '@shared/util/units';
import type { SegmentOption } from '@shared/ui/segmented-switch.models';
import type {
  ExerciseCardVm,
  ExerciseLogState,
  PickerFilter,
  PickerRowVm,
  SetChange,
  SetRowState,
} from './lift-log.models';

const LIFT_SESSIONS: readonly LiftSession[] = ['chest-triceps', 'back-biceps', 'shoulders-legs'];

/** A fresh exercise: its target sets, at the weight the hint suggests. */
export function startExercise(
  data: QuestData,
  exercise: Exercise,
  unit: LiftUnit,
): ExerciseLogState {
  const last = exerciseSessions(data, exercise.id).at(-1);
  const hint = nextWeightHint(exercise, last);
  let kg: number | null = null;
  if (exercise.trackBy === 'reps') {
    kg = 0;
  } else if (hint.kind === 'add' || hint.kind === 'repeat') {
    ({ kg } = hint);
  }
  const row: SetRowState = {
    weight: kg === null ? null : liftToUnit(kg, unit),
    reps: exercise.targetReps,
    isDone: false,
  };
  return { exerciseId: exercise.id, rows: Array.from({ length: exercise.targetSets }, () => row) };
}

/** The session's exercises from the person's list, ready to log. */
export function startSession(data: QuestData, session: LiftSession): readonly ExerciseLogState[] {
  const unit = data.settings.units.lifts;
  return activeExercises(data, session).map((e) => startExercise(data, e, unit));
}

/**
 * The lift day as typed so far, to keep while it's logged: weights in kg, and empty fields left
 * out.
 */
export function toLiftProgress(
  date: IsoDate,
  session: LiftSession,
  effort: Effort,
  states: readonly ExerciseLogState[],
  unit: LiftUnit,
): LiftInProgress {
  return {
    date,
    session,
    effort,
    exercises: states.map((state) => ({
      exerciseId: state.exerciseId,
      sets: state.rows.map((row) => ({
        ...(row.weight === null ? {} : { kg: liftFromUnit(row.weight, unit) }),
        ...(row.reps === null ? {} : { reps: row.reps }),
        isDone: row.isDone,
      })),
    })),
  };
}

/** A lift day kept in progress, back as the rows to carry on typing, in the person's unit. */
export function fromLiftProgress(
  progress: LiftInProgress,
  unit: LiftUnit,
): readonly ExerciseLogState[] {
  return progress.exercises.map((exercise) => ({
    exerciseId: exercise.exerciseId,
    rows: exercise.sets.map((set) => ({
      weight: set.kg === undefined ? null : liftToUnit(set.kg, unit),
      reps: set.reps ?? null,
      isDone: set.isDone,
    })),
  }));
}

export function changeSet(state: ExerciseLogState, change: SetChange): ExerciseLogState {
  return {
    ...state,
    rows: state.rows.map((row, i) =>
      i === change.index ? { ...row, [change.field]: change.value } : row,
    ),
  };
}

export function toggleSet(state: ExerciseLogState, index: number): ExerciseLogState {
  return {
    ...state,
    rows: state.rows.map((row, i) => (i === index ? { ...row, isDone: !row.isDone } : row)),
  };
}

/** Another set like the last one, not yet done. */
export function addSet(state: ExerciseLogState): ExerciseLogState {
  const last = state.rows.at(-1) ?? { weight: null, reps: null, isDone: false };
  return { ...state, rows: [...state.rows, { ...last, isDone: false }] };
}

function isSet(row: SetRowState): row is SetRowState & { weight: number; reps: number } {
  return (
    row.isDone &&
    row.weight !== null &&
    row.weight >= 0 &&
    row.reps !== null &&
    Number.isInteger(row.reps) &&
    row.reps > 0
  );
}

/** The ticked sets, in kg, as they're saved. */
export function toLiftSets(
  states: readonly ExerciseLogState[],
  unit: LiftUnit,
): readonly LiftSet[] {
  return states.flatMap((state) =>
    state.rows.filter(isSet).map((row) => ({
      exerciseId: state.exerciseId,
      kg: liftFromUnit(row.weight, unit),
      reps: row.reps,
    })),
  );
}

function lastLine(exercise: Exercise, data: QuestData, unit: LiftUnit): string {
  const sessions = exerciseSessions(data, exercise.id);
  const last = sessions.at(-1);
  if (last === undefined) {
    return 'First time';
  }
  if (exercise.trackBy === 'reps') {
    return `Last: ${last.sets.map((s) => s.reps).join(', ')} reps · best ${Math.max(...sessions.map((s) => s.mostReps))}`;
  }
  const top = Math.max(...last.sets.map((s) => s.kg));
  const best = exerciseBests(sessions).oneRepMax?.estimate;
  const bestText = best === undefined ? '' : ` · best 1RM ${formatLift(best, unit)}`;
  return `Last: ${last.sets.length} × ${last.sets.find((s) => s.kg === top)?.reps ?? 0} at ${formatLift(top, unit)}${bestText}`;
}

function hintLine(exercise: Exercise, data: QuestData, unit: LiftUnit): string | undefined {
  const hint = nextWeightHint(exercise, exerciseSessions(data, exercise.id).at(-1));
  switch (hint.kind) {
    case 'first-time':
      return undefined;
    case 'add':
      return `You hit ${exercise.targetSets} × ${exercise.targetReps} last time, so try ${formatLift(hint.kg, unit)} today`;
    case 'repeat':
      return `Stay at ${formatLift(hint.kg, unit)} until you hit ${exercise.targetSets} × ${exercise.targetReps}`;
    case 'more-reps':
      return `Aim for ${hint.lastReps + 1} reps in a set`;
    default:
      return assertNever(hint);
  }
}

export function toExerciseCardVm(
  data: QuestData,
  state: ExerciseLogState,
  unit: LiftUnit,
): ExerciseCardVm | undefined {
  const exercise = data.exercises.find((e) => e.id === state.exerciseId);
  if (exercise === undefined) {
    return undefined;
  }
  const sessions = exerciseSessions(data, exercise.id);
  const done = toLiftSets([state], unit);
  const isReps = exercise.trackBy === 'reps';
  const todayScore = isReps
    ? Math.max(0, ...done.map((s) => s.reps))
    : Math.max(0, ...done.map((s) => estimateOneRepMax(s.kg, s.reps)));
  const previous = isReps
    ? Math.max(0, ...sessions.map((s) => s.mostReps))
    : Math.max(0, ...sessions.map((s) => s.bestOneRepMax));
  let today: string | undefined;
  if (todayScore > 0) {
    today = isReps ? `Most reps ${todayScore}` : `Est. 1RM today ${formatLift(todayScore, unit)}`;
  }
  return {
    id: exercise.id,
    name: exercise.name,
    last: lastLine(exercise, data, unit),
    hint: hintLine(exercise, data, unit),
    weightLabel: isReps ? `Extra ${unit}` : unit,
    rows: state.rows.map((row, i) => ({ label: String(i + 1), ...row })),
    today,
    isNewBest: sessions.length > 0 && todayScore > previous,
    progress: `${state.rows.filter((r) => r.isDone).length} of ${state.rows.length} sets`,
  };
}

/** The picker's filters: the three plan days, then the whole list. */
export const PICKER_FILTERS: readonly (SegmentOption & { readonly id: PickerFilter })[] = [
  ...LIFT_SESSIONS.map((session) => ({ id: session, label: liftLabel(session) })),
  { id: 'all', label: 'All' },
];

export function parsePickerFilter(id: string): PickerFilter | undefined {
  return PICKER_FILTERS.find((f) => f.id === id)?.id;
}

/** The exercises to pick from, with those already on the log marked. */
export function toPickerRows(
  data: QuestData,
  filter: PickerFilter,
  states: readonly ExerciseLogState[],
): readonly PickerRowVm[] {
  return activeExercises(data, filter === 'all' ? undefined : filter).map((e) => ({
    id: e.id,
    name: e.name,
    meta: exerciseDetail(e),
    isAdded: states.some((state) => state.exerciseId === e.id),
  }));
}

/** Adds an exercise from the list to the log, once. */
export function addExercise(
  data: QuestData,
  states: readonly ExerciseLogState[],
  id: string,
): readonly ExerciseLogState[] {
  const exercise = activeExercises(data).find((e) => e.id === id);
  if (exercise === undefined || states.some((state) => state.exerciseId === exercise.id)) {
    return states;
  }
  return [...states, startExercise(data, exercise, data.settings.units.lifts)];
}

export function removeExercise(
  states: readonly ExerciseLogState[],
  id: string,
): readonly ExerciseLogState[] {
  return states.filter((state) => state.exerciseId !== id);
}

/** Applies a change to one exercise's sets. */
export function updateExerciseState(
  states: readonly ExerciseLogState[],
  id: string,
  change: (state: ExerciseLogState) => ExerciseLogState,
): readonly ExerciseLogState[] {
  return states.map((state) => (state.exerciseId === id ? change(state) : state));
}
