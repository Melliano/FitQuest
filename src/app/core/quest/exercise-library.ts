import type { Exercise } from '@core/models/quest.models';
import { catalogExercise } from './defaults';

/**
 * More exercises to pick from when setting up, beyond the starter list. Picked ones join the
 * person's own list; everything can be changed later in My lifts.
 */
export const EXERCISE_LIBRARY: readonly Exercise[] = [
  catalogExercise('incline-bench-press', 'Incline bench press', 'chest-triceps', 'barbell', 3, 8),
  catalogExercise(
    'dumbbell-bench-press',
    'Dumbbell bench press',
    'chest-triceps',
    'dumbbells',
    3,
    10,
  ),
  catalogExercise('chest-press-machine', 'Chest press machine', 'chest-triceps', 'machine', 3, 10),
  catalogExercise('cable-fly', 'Cable fly', 'chest-triceps', 'cable', 3, 12),
  catalogExercise('push-up', 'Push-up', 'chest-triceps', 'bodyweight', 3, 15),
  catalogExercise('skull-crusher', 'Skull crusher', 'chest-triceps', 'barbell', 3, 10),
  catalogExercise(
    'overhead-tricep-extension',
    'Overhead tricep extension',
    'chest-triceps',
    'dumbbells',
    3,
    12,
  ),
  catalogExercise('pull-up', 'Pull-up', 'back-biceps', 'bodyweight', 3, 8),
  catalogExercise('seated-cable-row', 'Seated cable row', 'back-biceps', 'cable', 3, 10),
  catalogExercise(
    'single-arm-dumbbell-row',
    'Single-arm dumbbell row',
    'back-biceps',
    'dumbbells',
    3,
    10,
  ),
  catalogExercise('romanian-deadlift', 'Romanian deadlift', 'back-biceps', 'barbell', 3, 8),
  catalogExercise('face-pull', 'Face pull', 'back-biceps', 'cable', 3, 15),
  catalogExercise('barbell-curl', 'Barbell curl', 'back-biceps', 'barbell', 3, 10),
  catalogExercise('hammer-curl', 'Hammer curl', 'back-biceps', 'dumbbells', 3, 12),
  catalogExercise(
    'dumbbell-shoulder-press',
    'Dumbbell shoulder press',
    'shoulders-legs',
    'dumbbells',
    3,
    10,
  ),
  catalogExercise('rear-delt-fly', 'Rear delt fly', 'shoulders-legs', 'dumbbells', 3, 15),
  catalogExercise('front-squat', 'Front squat', 'shoulders-legs', 'barbell', 3, 6),
  catalogExercise(
    'bulgarian-split-squat',
    'Bulgarian split squat',
    'shoulders-legs',
    'dumbbells',
    3,
    10,
  ),
  catalogExercise('leg-curl', 'Leg curl', 'shoulders-legs', 'machine', 3, 12),
  catalogExercise('leg-extension', 'Leg extension', 'shoulders-legs', 'machine', 3, 12),
  catalogExercise('calf-raise', 'Calf raise', 'shoulders-legs', 'machine', 3, 15),
  catalogExercise('kettlebell-swing', 'Kettlebell swing', 'shoulders-legs', 'kettlebell', 3, 15),
];
