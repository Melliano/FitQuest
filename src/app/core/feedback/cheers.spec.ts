import { cheer } from './cheers';

describe('cheer', () => {
  it('cheers what was done', () => {
    expect(
      cheer(
        { kind: 'cardio', activity: 'run', distanceKm: 5, durationSeconds: 1800, effort: 'steady' },
        0,
      ),
    ).toBe('Nice run.');
    expect(cheer({ kind: 'calories', kcal: 1600 }, 0)).toBe('Calories in. Easy points.');
    expect(cheer('day-won', 0)).toBe('Clean sweep. Day won.');
  });

  it('takes turns between its lines', () => {
    const lines = [0, 1, 2, 3].map((turn) =>
      cheer({ kind: 'lift', session: 'back-biceps', effort: 'steady', sets: [] }, turn),
    );

    expect(lines).toEqual([
      'Strong work.',
      'Lifted and logged.',
      'That one counts.',
      'Strong work.',
    ]);
  });
});
