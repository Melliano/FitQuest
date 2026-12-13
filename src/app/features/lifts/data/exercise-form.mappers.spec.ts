import { DEFAULT_EXERCISES } from '@core/quest/defaults';
import { newExerciseForm, toExerciseDraft, toExerciseForm } from './exercise-form.mappers';

describe('exercise form mappers', () => {
  it('turns a filled-in form into an exercise, with the step in kg', () => {
    const form = { ...newExerciseForm('lb'), name: ' RDL ', sessions: ['back-biceps'] as const };

    expect(toExerciseDraft(form, 'lb')).toEqual({
      name: 'RDL',
      sessions: ['back-biceps'],
      equipment: 'barbell',
      trackBy: 'weight',
      targetSets: 3,
      targetReps: 10,
      stepKg: 2.27,
    });
  });

  it.each([
    { name: 'no name', change: { name: '  ' } },
    { name: 'no sets', change: { targetSets: null } },
    { name: 'half a rep', change: { targetReps: 7.5 } },
    { name: 'no step', change: { step: 0 } },
  ])('waits while there is $name', ({ change }) => {
    expect(
      toExerciseDraft({ ...newExerciseForm('kg'), name: 'RDL', ...change }, 'kg'),
    ).toBeUndefined();
  });

  it('fills the form from an exercise', () => {
    const bench = DEFAULT_EXERCISES[0];
    if (!bench) {
      throw new Error('No starter exercises');
    }

    expect(toExerciseForm(bench, 'kg')).toMatchObject({ name: 'Bench press', step: 2.5 });
  });
});
