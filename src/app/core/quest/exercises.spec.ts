import type { ExerciseDraft } from '@core/models/quest.models';
import { aQuest } from '../../../testing/builders/quest';
import { DEFAULT_EXERCISES, toEntryId } from './defaults';
import {
  activeExercises,
  addExercise,
  archiveExercise,
  changeSettings,
  customExerciseDraft,
  suggestedExercises,
  suggestionDraft,
  updateExercise,
} from './exercises';

const rdl: ExerciseDraft = {
  name: ' Romanian deadlift ',
  sessions: ['back-biceps'],
  equipment: 'barbell',
  trackBy: 'weight',
  targetSets: 3,
  targetReps: 10,
  stepKg: 2.5,
};

describe('exercise list', () => {
  it('adds an exercise at the end, trimmed and not archived', () => {
    const data = addExercise(aQuest(), rdl, toEntryId('rdl'));

    expect(data.exercises.at(-1)).toEqual({
      ...rdl,
      name: 'Romanian deadlift',
      id: 'rdl',
      archived: false,
    });
  });

  it('changes one exercise and leaves the rest', () => {
    const data = updateExercise(aQuest(), toEntryId('exercise-bench-press'), {
      ...rdl,
      name: 'Paused bench',
    });

    expect(data.exercises[0]).toMatchObject({ id: 'exercise-bench-press', name: 'Paused bench' });
    expect(data.exercises.slice(1)).toEqual(DEFAULT_EXERCISES.slice(1));
  });

  it('archives an exercise so it leaves the active list', () => {
    const data = archiveExercise(aQuest(), toEntryId('exercise-dips'));

    expect(activeExercises(data, 'chest-triceps').map((e) => e.name)).toEqual([
      'Bench press',
      'Incline dumbbell press',
      'Tricep pushdown',
    ]);
    expect(data.exercises).toHaveLength(DEFAULT_EXERCISES.length);
  });

  it('lists every active exercise without a session', () => {
    expect(activeExercises(aQuest())).toHaveLength(DEFAULT_EXERCISES.length);
  });

  it('changes settings without touching the plan', () => {
    const data = changeSettings(aQuest(), {
      units: { bodyWeight: 'st', lifts: 'lb', distance: 'mi' },
    });

    expect(data.settings.units).toEqual({ bodyWeight: 'st', lifts: 'lb', distance: 'mi' });
    expect(data.settings.plan).toBe(aQuest().settings.plan);
  });
});

describe('exercises to add', () => {
  it('suggests starter and library exercises for one session, not those already on the list', () => {
    const names = suggestedExercises(aQuest(), 'chest-triceps').map((e) => e.name);

    expect(names).toContain('Incline bench press');
    expect(names).not.toContain('Bench press');
    expect(names).not.toContain('Pull-up');
  });

  it('suggests a starter exercise again once it is off the list, but not one typed the same', () => {
    const data = archiveExercise(aQuest(), toEntryId('exercise-bench-press'));
    const typed = addExercise(data, { ...rdl, name: 'pull-UP ' }, toEntryId('mine'));

    expect(suggestedExercises(data).map((e) => e.name)).toContain('Bench press');
    expect(suggestedExercises(typed).map((e) => e.name)).not.toContain('Pull-up');
  });

  it('turns a suggestion into an exercise to add', () => {
    expect(suggestionDraft('exercise-pull-up')).toEqual({
      name: 'Pull-up',
      sessions: ['back-biceps'],
      equipment: 'bodyweight',
      trackBy: 'reps',
      targetSets: 3,
      targetReps: 8,
      stepKg: 1,
    });
    expect(suggestionDraft('nope')).toBeUndefined();
  });

  it('starts a new exercise at 3 × 10 for the session it was made on', () => {
    expect(customExerciseDraft(' Hip thrust ', 'shoulders-legs', 'barbell')).toEqual({
      name: 'Hip thrust',
      sessions: ['shoulders-legs'],
      equipment: 'barbell',
      trackBy: 'weight',
      targetSets: 3,
      targetReps: 10,
      stepKg: 2.5,
    });
    expect(customExerciseDraft('Muscle-up', 'back-biceps', 'bodyweight')).toMatchObject({
      trackBy: 'reps',
      stepKg: 1,
    });
  });
});
