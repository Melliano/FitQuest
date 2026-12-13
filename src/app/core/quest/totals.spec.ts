import { type dailyGoals } from './rules';
import { milestones, pointsSummary, streak, totalEarned } from './totals';
import {
  aLift,
  aQuest,
  aRun,
  calories,
  inImperial,
  TODAY,
  weighIn,
} from '../../../testing/builders/quest';

function goal(set: ReturnType<typeof dailyGoals>, id: string) {
  const found = set.goals.find((g) => g.id === id);
  if (!found) {
    throw new Error(`No goal ${id}`);
  }
  return found;
}

describe('milestones and totals', () => {
  describe('milestones', () => {
    it('unlocks the first 5K from one run of 5 km or more', () => {
      const data = aQuest({ workouts: [aRun('2026-12-01', 3), aRun('2026-12-12', 5.2)] });

      const set = milestones(data, TODAY);

      expect(goal(set, 'first-5k').isDone).toBe(true);
      expect(goal(set, 'first-10k')).toMatchObject({ isDone: false, detail: 'Best so far 5.2 km' });
    });

    it('uses the units chosen in Settings', () => {
      const data = inImperial(
        aQuest({ workouts: [aRun('2026-12-12', 5.2)], weighIns: [weighIn('2026-12-12', 84.6)] }),
      );

      const set = milestones(data, TODAY);

      expect(goal(set, 'first-10k').detail).toBe('Best so far 3.2 mi');
      expect(goal(set, 'lose-5kg')).toMatchObject({ title: 'Lose 11 lb' });
      expect(goal(set, 'goal-weight')).toMatchObject({
        title: 'Reach 12 st 8.4 lb goal weight',
        detail: '10.1 lb to go',
      });
    });

    it('counts the longest run of days within the goal', () => {
      const days = [
        '2026-12-01',
        '2026-12-02',
        '2026-12-03',
        '2026-12-04',
        '2026-12-05',
        '2026-12-06',
        '2026-12-07',
      ];
      const data = aQuest({ calories: days.map((d) => calories(d, 1700)) });

      expect(goal(milestones(data, TODAY), 'within-streak').isDone).toBe(true);
    });

    it('adds a checkpoint every 2 kg down on the way to the goal weight', () => {
      // Start 88 kg, goal 80 kg: checkpoints under 86, 84 and 82 kg.
      const data = aQuest({ weighIns: [weighIn('2026-12-01', 83.9), weighIn('2026-12-12', 84.6)] });

      const set = milestones(data, TODAY);

      expect(
        set.goals.filter((g) => g.id.startsWith('checkpoint')).map((g) => [g.title, g.isDone]),
      ).toEqual([
        ['Under 86.0 kg', true],
        ['Under 84.0 kg', true],
        ['Under 82.0 kg', false],
      ]);
    });

    it('reaches the goal weight from any weigh-in at or below it', () => {
      const data = aQuest({ weighIns: [weighIn('2026-12-12', 80)] });

      expect(goal(milestones(data, TODAY), 'goal-weight').isDone).toBe(true);
    });
  });

  describe('totals', () => {
    it('is zero with nothing logged', () => {
      expect(totalEarned(aQuest(), TODAY)).toBe(0);
    });

    it('adds up daily, weekly, monthly and milestone points', () => {
      const data = aQuest({ workouts: [aRun('2026-12-12', 5.2)] });

      // Run day 52 + first 5K 250. Weekly and monthly goals aren't met.
      expect(totalEarned(data, TODAY)).toBe(52 + 250);
    });

    it('takes treats off the balance but not the level', () => {
      const data = aQuest({
        workouts: [aRun('2026-12-12', 5.2)],
        redemptions: [
          {
            id: aQuest().treats[0]?.id ?? fail(),
            treatId: aQuest().treats[0]?.id ?? fail(),
            title: 'Lie-in Sunday',
            cost: 100,
            date: TODAY,
          },
        ],
      });

      const summary = pointsSummary(data, TODAY);

      expect(summary).toMatchObject({
        earned: 302,
        spent: 100,
        balance: 202,
        level: 1,
        pointsIntoLevel: 302,
      });
    });

    it('counts the streak of finished days up to yesterday', () => {
      const data = aQuest({
        workouts: [aRun('2026-12-10', 5), aLift('2026-12-11', 'shoulders-legs')],
        calories: [calories('2026-12-10'), calories('2026-12-11')],
      });

      expect(streak(data, TODAY)).toBe(2);
    });
  });
});

function fail(): never {
  throw new Error('Missing test data');
}
