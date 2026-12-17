import {
  aLift,
  aLiftInProgress,
  aQuest,
  aRun,
  aRunWeek,
  aSet,
  calories,
  day,
  inImperial,
  aTimed,
  TODAY,
  weighIn,
  withPlan,
} from '../../../testing/builders/quest';
import { dailyGoals, earnedIn, monthlyGoals, weeklyGoals } from './rules';

function goal(set: ReturnType<typeof dailyGoals>, id: string) {
  const found = set.goals.find((g) => g.id === id);
  if (!found) {
    throw new Error(`No goal ${id}`);
  }
  return found;
}

describe('points rules', () => {
  describe('daily goals', () => {
    it('earns 10 points per km on a run day', () => {
      const data = aQuest({ workouts: [aRun('2026-12-12', 5.2, 1900)] });

      const session = goal(dailyGoals(data, TODAY, TODAY), 'session-0');

      expect(session).toMatchObject({
        isDone: true,
        points: 52,
        title: 'Run · 5.2 km',
        detail: '31:40',
      });
    });

    it('leaves a run open, earning per km of what is logged', () => {
      const data = aQuest({ runWeeks: [aRunWeek('2026-12-07', 5, 6, 10)] });

      expect(goal(dailyGoals(data, TODAY, TODAY), 'session-0')).toMatchObject({
        isDone: false,
        points: 0,
        title: 'Run',
        detail: '+10 per km',
      });
      expect(goal(dailyGoals(inImperial(data), TODAY, TODAY), 'session-0').detail).toBe(
        '+16 per mi',
      );
    });

    it('earns for the distance run', () => {
      const data = aQuest({ workouts: [aRun('2026-12-12', 8.4, 2900)] });

      expect(goal(dailyGoals(data, TODAY, TODAY), 'session-0')).toMatchObject({
        isDone: true,
        points: 84,
        title: 'Run · 8.4 km',
        detail: '48:20',
      });
    });

    it('does not count a lift on a run day', () => {
      const data = aQuest({ workouts: [aLift('2026-12-12')] });

      expect(goal(dailyGoals(data, TODAY, TODAY), 'session-0').isDone).toBe(false);
    });

    it('earns 60 points for any lift on a lifting day', () => {
      const data = aQuest({ workouts: [aLift('2026-12-07', 'back-biceps')] });

      const session = goal(dailyGoals(data, day('2026-12-07'), TODAY), 'session-0');

      expect(session).toMatchObject({ isDone: true, points: 60, title: 'Chest & triceps' });
    });

    it('says how many sets a lift day logged, or how many exercises to log', () => {
      const monday = day('2026-12-07');
      const before = goal(dailyGoals(aQuest(), monday, TODAY), 'session-0');
      const after = goal(
        dailyGoals(
          aQuest({ workouts: [aLift('2026-12-07', 'chest-triceps', [aSet(70, 8), aSet(70, 8)])] }),
          monday,
          TODAY,
        ),
        'session-0',
      );

      expect(before.detail).toBe('Log sets for 4 exercises');
      expect(after.detail).toBe('2 sets logged');
    });

    it('says a lift day is in progress, with the sets ticked so far, until it is logged', () => {
      const monday = day('2026-12-07');
      const data = aQuest({ liftsInProgress: [aLiftInProgress('2026-12-07', 2)] });
      const session = goal(dailyGoals(data, monday, TODAY), 'session-0');

      expect(session).toMatchObject({
        detail: 'In progress · 2 of 3 sets ticked',
        isDone: false,
        points: 60,
      });
    });

    it('asks for a daily weigh-in that earns nothing and isn’t needed for the bonus', () => {
      const data = aQuest({ weighIns: [weighIn('2026-12-07', 85), weighIn('2026-12-12', 84.4)] });

      const set = dailyGoals(data, TODAY, TODAY);
      const missing = goal(dailyGoals(data, day('2026-12-11'), TODAY), 'weigh-in');

      expect(goal(set, 'weigh-in')).toMatchObject({
        isDone: true,
        isExtra: true,
        points: 0,
        detail: '84.4 kg · 2 of 5 days this week',
      });
      expect(missing).toMatchObject({
        isDone: false,
        detail: 'Counts towards 5 days this week · 1 so far',
      });
    });

    it('earns 20 points once for new bests on a lifting day, without needing them for the bonus', () => {
      const data = aQuest({
        workouts: [
          aLift('2026-11-30', 'chest-triceps', [aSet(70, 8), aSet(0, 10, 'exercise-dips')]),
          aLift('2026-12-07', 'chest-triceps', [aSet(72.5, 8), aSet(0, 12, 'exercise-dips')]),
        ],
        calories: [calories('2026-12-07', 1700)],
      });

      const set = dailyGoals(data, day('2026-12-07'), TODAY);

      expect(goal(set, 'new-best')).toMatchObject({
        isDone: true,
        points: 20,
        isExtra: true,
        detail: 'Bench press, Dips',
      });
      expect(set.isBonusEarned).toBe(true);
    });

    it('has one calorie mission from 17 December: +40 within, crossed out when over', () => {
      const later = day('2026-12-20');
      const data = aQuest({
        calories: [calories('2026-12-17', 1700), calories('2026-12-18', 1900)],
      });

      const within = dailyGoals(data, day('2026-12-17'), later);
      const over = dailyGoals(data, day('2026-12-18'), later);
      const none = dailyGoals(data, day('2026-12-19'), later);

      expect(within.goals.filter((g) => g.tone === 'food').map((g) => g.id)).toEqual(['calories']);
      expect(goal(within, 'calories')).toMatchObject({
        title: 'Stay within 1,750 kcal',
        points: 40,
        isDone: true,
        isMissed: false,
      });
      expect(goal(over, 'calories')).toMatchObject({
        isDone: false,
        isMissed: true,
        detail: 'Over by 150 kcal',
      });
      expect(goal(none, 'calories')).toMatchObject({ isMissed: false, detail: 'Not logged' });
    });

    it('has no new-best goal from 17 December, when the mission was dropped', () => {
      const data = aQuest({
        workouts: [
          aLift('2026-12-14', 'chest-triceps', [aSet(70, 8)]),
          aLift('2026-12-18', 'chest-triceps', [aSet(80, 8)]),
        ],
      });

      const ids = dailyGoals(data, day('2026-12-18'), day('2026-12-18')).goals.map((g) => g.id);

      expect(ids).not.toContain('new-best');
    });

    it('has no new-best goal on a run day', () => {
      expect(dailyGoals(aQuest(), TODAY, TODAY).goals.map((g) => g.id)).not.toContain('new-best');
    });

    it('leaves a rest day undone until it is marked as rested', () => {
      const session = goal(dailyGoals(aQuest(), day('2026-12-13'), TODAY), 'rest');

      expect(session).toMatchObject({ isDone: false, points: 0, title: 'Rest day' });
    });

    it('counts a rest day once it is marked as rested', () => {
      const data = aQuest({ restDays: [day('2026-12-13')] });

      const session = goal(dailyGoals(data, day('2026-12-13'), TODAY), 'rest');

      expect(session).toMatchObject({ isDone: true, detail: 'Recovery counts too' });
    });

    it("keeps today's calorie goal pending until midnight", () => {
      const data = aQuest({ calories: [calories('2026-12-12', 1480)] });

      const within = goal(dailyGoals(data, TODAY, TODAY), 'within-calories');

      expect(within).toMatchObject({
        isDone: false,
        isPending: true,
        detail: '270 kcal left · counts at midnight',
      });
    });

    it('counts a past day within the goal', () => {
      const data = aQuest({ calories: [calories('2026-12-11', 1750)] });

      expect(goal(dailyGoals(data, day('2026-12-11'), TODAY), 'within-calories').isDone).toBe(true);
    });

    it('does not count a day over the goal', () => {
      const data = aQuest({ calories: [calories('2026-12-11', 1751)] });

      const within = goal(dailyGoals(data, day('2026-12-11'), TODAY), 'within-calories');

      expect(within).toMatchObject({ isDone: false, detail: '1 kcal over' });
    });

    it('adds the 50 point bonus when all three are done', () => {
      const data = aQuest({
        workouts: [aRun('2026-12-10', 5, 1800)],
        calories: [calories('2026-12-10', 1600)],
      });

      const set = dailyGoals(data, day('2026-12-10'), TODAY);

      expect(set.isBonusEarned).toBe(true);
      expect(earnedIn(set)).toBe(50 + 10 + 30 + 50);
    });
  });

  describe('weekly goals', () => {
    it('needs both 3 runs and 15 km for the run goal', () => {
      const short = aQuest({
        workouts: [aRun('2026-12-08', 4), aRun('2026-12-10', 4), aRun('2026-12-12', 4)],
      });
      const long = aQuest({
        workouts: [aRun('2026-12-08', 5), aRun('2026-12-10', 5), aRun('2026-12-12', 5)],
      });

      expect(goal(weeklyGoals(short, TODAY, TODAY), 'runs').isDone).toBe(false);
      expect(goal(weeklyGoals(long, TODAY, TODAY), 'runs').isDone).toBe(true);
    });

    it('only counts workouts from Monday to Sunday', () => {
      const data = aQuest({
        workouts: [
          aLift('2026-12-06'),
          aLift('2026-12-07'),
          aLift('2026-12-09'),
          aLift('2026-12-14'),
        ],
      });

      expect(goal(weeklyGoals(data, TODAY, TODAY), 'lifts').have).toBe(2);
    });

    it('earns the 150 point bonus when all five are done', () => {
      const week = [
        '2026-12-07',
        '2026-12-08',
        '2026-12-09',
        '2026-12-10',
        '2026-12-11',
        '2026-12-12',
        '2026-12-13',
      ];
      const data = aQuest({
        workouts: [
          aLift('2026-12-07'),
          aLift('2026-12-09'),
          aLift('2026-12-11'),
          aRun('2026-12-08', 5),
          aRun('2026-12-10', 5),
          aRun('2026-12-12', 5),
        ],
        calories: week.map((d) => calories(d, 1600)),
        weighIns: ['2026-12-07', '2026-12-08', '2026-12-10', '2026-12-12', '2026-12-13'].map((d) =>
          weighIn(d, 85),
        ),
      });

      const set = weeklyGoals(data, day('2026-12-13'), day('2026-12-14'));

      expect(set.isBonusEarned).toBe(true);
      expect(earnedIn(set)).toBe(100 + 100 + 40 + 80 + 20 + 150);
    });
  });

  it('asks for weigh-ins on 5 days from the week of 14 December, twice before it', () => {
    const before = goal(weeklyGoals(aQuest(), day('2026-12-07'), TODAY), 'weigh-ins');
    const after = goal(weeklyGoals(aQuest(), day('2026-12-14'), TODAY), 'weigh-ins');

    expect([before.title, before.need]).toEqual(['Weigh in twice', 2]);
    expect([after.title, after.need]).toEqual(['Weigh in on 5 days', 5]);
  });

  describe('monthly goals', () => {
    it('measures weight lost from the last weigh-in before the month', () => {
      const data = aQuest({
        weighIns: [
          weighIn('2026-11-28', 86),
          weighIn('2026-12-05', 85.1),
          weighIn('2026-12-12', 84.6),
        ],
      });

      const loss = goal(monthlyGoals(data, TODAY, TODAY), 'weight-loss');

      expect(loss).toMatchObject({ have: 1.4, isDone: false, detail: '1.4 of 2 kg' });
    });

    it('shows distances and weight loss in the units chosen in Settings', () => {
      const data = inImperial(
        aQuest({
          workouts: [aRun('2026-12-12', 5.2)],
          weighIns: [weighIn('2026-11-28', 86), weighIn('2026-12-12', 84.6)],
        }),
      );

      expect(goal(dailyGoals(data, TODAY, TODAY), 'session-0').title).toBe('Run · 3.2 mi');
      expect(goal(weeklyGoals(data, TODAY, TODAY), 'runs')).toMatchObject({
        title: '3 runs, 9.3 mi in total',
        detail: '1 of 3 runs · 3.2 of 9.3 mi',
      });
      expect(goal(monthlyGoals(data, TODAY, TODAY), 'run-count')).toMatchObject({
        title: 'Run 12 times',
        detail: '1 of 12 runs · any distance',
      });
      expect(goal(monthlyGoals(data, TODAY, TODAY), 'weight-loss')).toMatchObject({
        title: 'Lose 4.4 lb this month',
        detail: '3.1 of 4.4 lb',
      });
    });

    it('needs calories logged on every day of the month', () => {
      const data = aQuest({ calories: [calories('2026-12-01')] });

      expect(goal(monthlyGoals(data, TODAY, TODAY), 'logged')).toMatchObject({ have: 1, need: 31 });
    });
  });
});

describe('flexible days', () => {
  // Thursday 17 December 2026: the first flexible day, a run day in the default plan.
  const thursday = day('2026-12-17');
  const later = day('2026-12-31');

  it('shows yoga done in place of a planned run', () => {
    const data = aQuest({ workouts: [aTimed('2026-12-17', 'yoga', 32)] });

    expect(goal(dailyGoals(data, thursday, later), 'session-0')).toMatchObject({
      title: 'Yoga instead of run',
      detail: '32 min',
      points: 60,
      isDone: true,
    });
  });

  it('asks for each planned session, with its target', () => {
    const data = withPlan(aQuest(), {
      thu: [{ activity: 'run', amount: 5 }, { activity: 'yoga' }],
    });
    const goals = dailyGoals(data, thursday, later).goals;

    expect(goals.slice(0, 2).map((g) => [g.id, g.title, g.detail, g.points])).toEqual([
      ['session-0', 'Run', '+10 per km', 0],
      ['session-1', 'Yoga · 30 min', '+60 at 30 min', 60],
    ]);
  });

  it('adds a session done beyond the plan as an extra the bonus does not need', () => {
    const data = aQuest({
      workouts: [aRun('2026-12-17', 5), aTimed('2026-12-17', 'pilates', 45)],
      calories: [calories('2026-12-17')],
      steps: [{ date: thursday, steps: 10200 }],
    });
    const set = dailyGoals(data, thursday, later);

    expect(goal(set, 'extra-0')).toMatchObject({
      title: 'Pilates · 45 min',
      detail: 'Extra session',
      points: 60,
      isExtra: true,
    });
    expect(set.isBonusEarned).toBe(true);
  });

  it('notes a session past the daily limit earns nothing', () => {
    const data = aQuest({
      workouts: [aRun('2026-12-17', 2), aLift('2026-12-17'), aTimed('2026-12-17')],
    });

    const run = goal(dailyGoals(data, thursday, later), 'session-0');

    expect(run.points).toBe(0);
    expect(run.detail).toContain('no points: 2 sessions a day max');
  });

  it('counts a rest day done when a session was done instead', () => {
    const data = aQuest({ workouts: [aTimed('2026-12-20')] });

    expect(goal(dailyGoals(data, day('2026-12-20'), later), 'rest').isDone).toBe(true);
  });

  it('asks for the day’s steps, needed for the daily bonus while steps are on', () => {
    const data = aQuest({ steps: [{ date: thursday, steps: 6240 }] });
    const steps = goal(dailyGoals(data, thursday, later), 'steps');

    expect(steps).toMatchObject({
      title: 'Walk 10,000 steps',
      detail: '6,240 so far · 3,760 to go',
      points: 30,
      isDone: false,
      isExtra: false,
    });
    const off = aQuest({ settings: { ...aQuest().settings, steps: { on: false, target: 10000 } } });
    expect(dailyGoals(off, thursday, later).goals.map((g) => g.id)).not.toContain('steps');
    expect(dailyGoals(data, day('2026-12-15'), later).goals.map((g) => g.id)).not.toContain(
      'steps',
    );
  });

  it('sets the week’s session and run goals from the plan', () => {
    const monday = day('2026-12-21');
    const data = withPlan(
      aQuest({
        workouts: [aLift('2026-12-21'), aTimed('2026-12-22'), aRun('2026-12-22', 6)],
      }),
      { tue: [{ activity: 'run' }, { activity: 'yoga' }] },
    );
    const week = weeklyGoals(data, monday, later);

    expect(week.goals.slice(0, 3).map((g) => [g.id, g.title, g.have, g.need, g.points])).toEqual([
      ['sessions', '7 sessions', 3, 7, 150],
      ['run-count', 'Run 3 times', 1, 3, 50],
      ['step-days', 'Hit 10,000 steps on 5 days', 0, 5, 40],
    ]);
  });

  it('keeps the old weekly goals for the week before', () => {
    const ids = weeklyGoals(aQuest(), day('2026-12-07'), later).goals.map((g) => g.id);

    expect(ids.slice(0, 2)).toEqual(['lifts', 'runs']);
  });

  it('sets the month’s session goal from the plan, and runs as a week’s × 4', () => {
    const month = monthlyGoals(aQuest(), day('2027-01-04'), day('2027-01-04'));

    expect(month.goals.slice(0, 2).map((g) => [g.id, g.title, g.points])).toEqual([
      ['sessions', '26 sessions', 450],
      ['run-count', 'Run 12 times', 150],
    ]);
  });
});
