import { assertNever } from '@shared/util/assert-never';
import type { CardioActivity, Equipment, Exercise, LiftSession } from '@core/models/quest.models';

export function liftLabel(session: LiftSession): string {
  switch (session) {
    case 'chest-triceps':
      return 'Chest & triceps';
    case 'back-biceps':
      return 'Back & biceps';
    case 'shoulders-legs':
      return 'Shoulders & legs';
    default:
      return assertNever(session);
  }
}

export function cardioLabel(activity: CardioActivity): string {
  switch (activity) {
    case 'run':
      return 'Run';
    case 'walk':
      return 'Walk';
    case 'cycle':
      return 'Cycle';
    case 'swim':
      return 'Swim';
    default:
      return assertNever(activity);
  }
}

export function equipmentLabel(equipment: Equipment): string {
  switch (equipment) {
    case 'barbell':
      return 'Barbell';
    case 'dumbbells':
      return 'Dumbbells';
    case 'machine':
      return 'Machine';
    case 'cable':
      return 'Cable';
    case 'kettlebell':
      return 'Kettlebell';
    case 'bodyweight':
      return 'Bodyweight';
    default:
      return assertNever(equipment);
  }
}

/** "Barbell · 3 × 8", or "Bodyweight · 3 × max" for an exercise counted in reps. */
export function exerciseDetail(exercise: Exercise): string {
  const target =
    exercise.trackBy === 'reps'
      ? `${exercise.targetSets} × max`
      : `${exercise.targetSets} × ${exercise.targetReps}`;
  return `${equipmentLabel(exercise.equipment)} · ${target}`;
}
