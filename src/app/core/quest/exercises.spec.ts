import type { ExerciseDraft } from '@core/models/quest.models';
import { aQuest } from '../../../testing/builders/quest';
import { DEFAULT_EXERCISES, toEntryId } from './defaults';
import {
  activeExercises,
  addExercise,
  archiveExercise,
  changeSettings,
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
