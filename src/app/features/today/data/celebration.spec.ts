import { day } from '../../../../testing/builders/quest';
import { celebrationBetween, NO_CELEBRATION, type TodayProgress } from './celebration';

const today = day('2026-12-13');

function progress(overrides: Partial<TodayProgress> = {}): TodayProgress {
  return { day: today, done: [], isBonusEarned: false, level: 2, ...overrides };
}

describe('celebrationBetween', () => {
  it('has nothing to celebrate on the first look', () => {
    expect(celebrationBetween(undefined, progress({ done: ['run'] }))).toEqual(NO_CELEBRATION);
  });

  it('marks missions done since the last look', () => {
    expect(
      celebrationBetween(progress({ done: ['run'] }), progress({ done: ['run', 'log-calories'] })),
    ).toEqual({ justDone: ['log-calories'], win: undefined });
  });

  it('makes clearing the day or reaching a level a big win, each with its own line', () => {
    expect(celebrationBetween(progress(), progress({ isBonusEarned: true })).win).toBe(
      'Clean sweep. Day won.',
    );
    expect(celebrationBetween(progress(), progress({ level: 3 })).win).toBe('Level 3 reached!');
  });

  it('starts afresh on a new day', () => {
    expect(
      celebrationBetween(progress(), progress({ day: day('2026-12-14'), done: ['run'] })),
    ).toEqual(NO_CELEBRATION);
  });
});
