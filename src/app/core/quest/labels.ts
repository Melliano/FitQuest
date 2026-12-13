import { assertNever } from '@shared/util/assert-never';
import type {
  CardioActivity,
  Equipment,
  Exercise,
  LiftSession,
  PlannedSession,
} from '@core/models/quest.models';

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
    default:
      return assertNever(activity);
  }
}

/** The two-line tag in the week plan: "Chest\nTris", "Run", "Rest". */
export function planTag(session: PlannedSession): string {
  switch (session) {
    case 'chest-triceps':
      return 'Chest\nTris';
    case 'back-biceps':
      return 'Back\nBis';
    case 'shoulders-legs':
      return 'Shldrs\nLegs';
    case 'run':
      return 'Run';
    case 'rest':
      return 'Rest';
    default:
      return assertNever(session);
  }
}

/** The full name of a planned session: "Chest & triceps", "Run", "Rest". */
export function planLabel(session: PlannedSession): string {
  switch (session) {
    case 'chest-triceps':
    case 'back-biceps':
    case 'shoulders-legs':
      return liftLabel(session);
    case 'run':
      return 'Run';
    case 'rest':
      return 'Rest';
    default:
      return assertNever(session);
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
