import { aQuest, calories, TODAY, weighIn } from '../../../testing/builders/quest';
import { toEntryId } from './defaults';
import { applyEntry, redeemTreat } from './entries';

describe('applyEntry', () => {
  it('adds a workout with its id and date', () => {
    const data = applyEntry(
      aQuest(),
      { kind: 'lift', session: 'back-biceps', effort: 'easy', sets: [] },
      TODAY,
      toEntryId('new'),
    );

    expect(data.workouts).toEqual([
      { kind: 'lift', session: 'back-biceps', effort: 'easy', sets: [], id: 'new', date: TODAY },
    ]);
  });

  it("replaces the day's calorie total rather than adding a second one", () => {
    const start = aQuest({ calories: [calories('2026-12-12', 900), calories('2026-12-11', 1600)] });

    const data = applyEntry(start, { kind: 'calories', kcal: 1480 }, TODAY, toEntryId('x'));

    expect(data.calories).toEqual([calories('2026-12-11', 1600), calories('2026-12-12', 1480)]);
  });

  it("replaces the day's weigh-in", () => {
    const start = aQuest({ weighIns: [weighIn('2026-12-12', 85)] });

    const data = applyEntry(start, { kind: 'weigh-in', kg: 84.6 }, TODAY, toEntryId('x'));

    expect(data.weighIns).toEqual([weighIn('2026-12-12', 84.6)]);
  });
});

describe('redeemTreat', () => {
  const treats = [{ id: toEntryId('cinema'), title: 'Cinema night', cost: 3000 }];

  it('records the treat when there are enough points', () => {
    const result = redeemTreat(
      aQuest({ treats }),
      toEntryId('cinema'),
      3000,
      TODAY,
      toEntryId('r1'),
    );

    expect(result.status).toBe('redeemed');
    expect(result.status === 'redeemed' && result.data.redemptions).toEqual([
      { id: 'r1', treatId: 'cinema', title: 'Cinema night', cost: 3000, date: TODAY },
    ]);
  });

  it('says how many more points are needed', () => {
    const result = redeemTreat(
      aQuest({ treats }),
      toEntryId('cinema'),
      2450,
      TODAY,
      toEntryId('r1'),
    );

    expect(result).toEqual({ status: 'not-enough-points', needed: 550 });
  });

  it('reports a treat that no longer exists', () => {
    const result = redeemTreat(aQuest({ treats }), toEntryId('spa'), 99999, TODAY, toEntryId('r1'));

    expect(result).toEqual({ status: 'not-found' });
  });
});
