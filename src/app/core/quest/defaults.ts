import { clockTime } from '@shared/util/clock-time';
import type {
  EntryId,
  Equipment,
  Exercise,
  LiftSession,
  QuestData,
  QuestSettings,
  Treat,
} from '@core/models/quest.models';

/** The plan, goal and weights from the design. Changeable in settings later. */
export const DEFAULT_SETTINGS: QuestSettings = {
  calorieGoal: 1750,
  startWeightKg: 88,
  goalWeightKg: 80,
  weightGoalAim: { by: 'pace', kgPerWeek: 0.5 },
  units: { bodyWeight: 'kg', lifts: 'kg', distance: 'km' },
  theme: 'system',
  reminders: {
    weighIn: { on: true, time: clockTime('08:00') },
    calories: { on: true, time: clockTime('21:30') },
    liftDay: { on: false, time: clockTime('07:00') },
  },
  feedback: { sounds: true, vibration: true },
  steps: { on: true, target: 10000 },
  plan: {
    mon: [{ activity: 'chest-triceps' }],
    tue: [{ activity: 'run' }],
    wed: [{ activity: 'back-biceps' }],
    thu: [{ activity: 'run' }],
    fri: [{ activity: 'shoulders-legs' }],
    sat: [{ activity: 'run' }],
    sun: [],
  },
  pastPlans: [],
};

function treat(id: string, title: string, cost: number): Treat {
  return { id: toEntryId(id), title, cost };
}

function isEntryId(value: string): value is EntryId {
  return value.length > 0;
}

/** Ids are opaque, non-empty strings; this is the one place they're made (§7.2 branded ids). */
export function toEntryId(value: string): EntryId {
  if (!isEntryId(value)) {
    throw new Error('An id cannot be empty.');
  }
  return value;
}

export const DEFAULT_TREATS: readonly Treat[] = [
  treat('treat-lie-in', 'Lie-in Sunday', 800),
  treat('treat-takeaway', 'Takeaway night', 2500),
  treat('treat-cinema', 'Cinema night', 3000),
  treat('treat-trainers', 'New running trainers', 8000),
  treat('treat-spa', 'Spa day', 12000),
];

/** An exercise for the starter list or the library: steps of 1 kg for dumbbells and bodyweight. */
export function catalogExercise(
  id: string,
  name: string,
  session: LiftSession,
  equipment: Equipment,
  targetSets: number,
  targetReps: number,
): Exercise {
  const isBodyweight = equipment === 'bodyweight';
  return {
    id: toEntryId(`exercise-${id}`),
    name,
    sessions: [session],
    equipment,
    trackBy: isBodyweight ? 'reps' : 'weight',
    targetSets,
    targetReps,
    stepKg: isBodyweight || equipment === 'dumbbells' ? 1 : 2.5,
    archived: false,
  };
}

/** A starter list, four per lifting session. Everything in it can be changed or archived. */
export const DEFAULT_EXERCISES: readonly Exercise[] = [
  catalogExercise('bench-press', 'Bench press', 'chest-triceps', 'barbell', 3, 8),
  catalogExercise(
    'incline-dumbbell-press',
    'Incline dumbbell press',
    'chest-triceps',
    'dumbbells',
    3,
    10,
  ),
  catalogExercise('tricep-pushdown', 'Tricep pushdown', 'chest-triceps', 'cable', 3, 12),
  catalogExercise('dips', 'Dips', 'chest-triceps', 'bodyweight', 3, 10),
  catalogExercise('deadlift', 'Deadlift', 'back-biceps', 'barbell', 3, 5),
  catalogExercise('lat-pulldown', 'Lat pulldown', 'back-biceps', 'cable', 3, 10),
  catalogExercise('barbell-row', 'Barbell row', 'back-biceps', 'barbell', 3, 8),
  catalogExercise('bicep-curl', 'Bicep curl', 'back-biceps', 'dumbbells', 3, 10),
  catalogExercise('back-squat', 'Back squat', 'shoulders-legs', 'barbell', 3, 5),
  catalogExercise('overhead-press', 'Overhead press', 'shoulders-legs', 'barbell', 3, 8),
  catalogExercise('leg-press', 'Leg press', 'shoulders-legs', 'machine', 3, 12),
  catalogExercise('lateral-raise', 'Lateral raise', 'shoulders-legs', 'dumbbells', 3, 15),
];

export function emptyQuest(): QuestData {
  return {
    settings: DEFAULT_SETTINGS,
    exercises: DEFAULT_EXERCISES,
    workouts: [],
    calories: [],
    weighIns: [],
    treats: DEFAULT_TREATS,
    redemptions: [],
    restDays: [],
    liftsInProgress: [],
    runWeeks: [],
    activities: [],
    steps: [],
  };
}
