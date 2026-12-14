import { DEFAULT_EXERCISES } from './defaults';
import { EXERCISE_LIBRARY } from './exercise-library';

describe('exercise library', () => {
  it('has unique ids that don’t clash with the starter list', () => {
    const ids = [...DEFAULT_EXERCISES, ...EXERCISE_LIBRARY].map((e) => e.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it('offers a few for every lift day', () => {
    for (const session of ['chest-triceps', 'back-biceps', 'shoulders-legs'] as const) {
      expect(EXERCISE_LIBRARY.filter((e) => e.sessions.includes(session)).length).toBeGreaterThan(
        5,
      );
    }
  });
});
