import type { Exercise, ExerciseDraft } from '@core/models/quest.models';
import type { LiftUnit } from '@shared/models/units.models';
import { liftFromUnit, liftToUnit } from '@shared/util/units';
import type { ExerciseFormValue } from './lifts.models';

const DEFAULT_STEP_KG = 2.5;
const DEFAULT_STEP_LB = 5;
const DEFAULT_SETS = 3;
const DEFAULT_REPS = 10;

/** A blank form, ready for a new exercise. */
export function newExerciseForm(unit: LiftUnit): ExerciseFormValue {
  return {
    name: '',
    sessions: [],
    equipment: 'barbell',
    trackBy: 'weight',
    targetSets: DEFAULT_SETS,
    targetReps: DEFAULT_REPS,
    step: unit === 'kg' ? DEFAULT_STEP_KG : DEFAULT_STEP_LB,
  };
}

/** An exercise's form for editing, with its step in the person's unit. */
export function toExerciseForm(exercise: Exercise, unit: LiftUnit): ExerciseFormValue {
  return {
    name: exercise.name,
    sessions: exercise.sessions,
    equipment: exercise.equipment,
    trackBy: exercise.trackBy,
    targetSets: exercise.targetSets,
    targetReps: exercise.targetReps,
    step: liftToUnit(exercise.stepKg, unit),
  };
}

function isWhole(value: number | null): value is number {
  return value !== null && Number.isInteger(value) && value > 0;
}

/** The exercise the form describes, or undefined while something is missing. */
export function toExerciseDraft(
  form: ExerciseFormValue,
  unit: LiftUnit,
): ExerciseDraft | undefined {
  const name = form.name.trim();
  const { step } = form;
  if (
    name === '' ||
    !isWhole(form.targetSets) ||
    !isWhole(form.targetReps) ||
    step === null ||
    !(step > 0)
  ) {
    return undefined;
  }
  return {
    name,
    sessions: form.sessions,
    equipment: form.equipment,
    trackBy: form.trackBy,
    targetSets: form.targetSets,
    targetReps: form.targetReps,
    stepKg: liftFromUnit(step, unit),
  };
}
