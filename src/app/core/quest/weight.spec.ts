import { aQuest, calories, day, TODAY, weighIn } from '../../../testing/builders/quest';
import {
  goalPlan,
  projectGoal,
  trendLine,
  trendOn,
  weeklyPace,
  weightDays,
  weightMonths,
  weightWeeks,
} from './weight';

/** Saturday weigh-ins falling 0.5 kg a week, from 86.0 on 14 Nov to 84.0 on 12 Dec (TODAY). */
const steadyLoss = [
  weighIn('2026-11-14', 86.0),
  weighIn('2026-11-21', 85.5),
  weighIn('2026-11-28', 85.0),
  weighIn('2026-12-05', 84.5),
  weighIn('2026-12-12', 84.0),
];

describe('weight maths', () => {
  it('averages the week up to a day for the trend', () => {
    const data = aQuest({
      weighIns: [
        weighIn('2026-12-01', 90),
        weighIn('2026-12-07', 85.0),
        weighIn('2026-12-12', 84.6),
      ],
    });

    expect(trendOn(data, TODAY)).toBe(84.8);
    expect(trendOn(data, day('2026-11-30'))).toBeUndefined();
  });

  it('falls back to the last weigh-in after a quiet week', () => {
    const data = aQuest({ weighIns: [weighIn('2026-11-20', 86.2)] });

    expect(trendOn(data, TODAY)).toBe(86.2);
  });

  it('gives the trend at each weigh-in', () => {
    const data = aQuest({ weighIns: [weighIn('2026-12-12', 84), weighIn('2026-12-10', 85)] });

    expect(trendLine(data)).toEqual([
      { date: day('2026-12-10'), kg: 85 },
      { date: day('2026-12-12'), kg: 84.5 },
    ]);
  });

  describe('weeklyPace', () => {
    it('is the slope over the last four weeks', () => {
      expect(weeklyPace(aQuest({ weighIns: steadyLoss }), TODAY)).toBe(-0.5);
    });

    it('waits for two weigh-ins a week apart', () => {
      const data = aQuest({ weighIns: [weighIn('2026-12-08', 85), weighIn('2026-12-12', 84)] });

      expect(weeklyPace(data, TODAY)).toBeUndefined();
    });
  });

  describe('projectGoal', () => {
    it('projects the goal at the current pace, with a range', () => {
      // 84.0 trend to 80 kg at 0.5 kg a week: 8 weeks.
      expect(projectGoal(aQuest({ weighIns: steadyLoss }), TODAY)).toEqual({
        kind: 'on-the-way',
        date: day('2027-02-06'),
        earliest: day('2027-01-26'),
        latest: day('2027-02-25'),
      });
    });

    it('says when the weight is not moving', () => {
      const data = aQuest({ weighIns: [weighIn('2026-11-28', 84), weighIn('2026-12-12', 84.2)] });

      expect(projectGoal(data, TODAY)).toEqual({ kind: 'not-moving' });
    });

    it('says when the goal is reached', () => {
      expect(projectGoal(aQuest({ weighIns: [weighIn('2026-12-12', 79.8)] }), TODAY)).toEqual({
        kind: 'reached',
      });
    });

    it('needs weigh-ins first', () => {
      expect(projectGoal(aQuest(), TODAY)).toEqual({ kind: 'not-enough-data' });
    });
  });

  it('averages each week and sets it beside its calories', () => {
    const data = aQuest({
      weighIns: [
        weighIn('2026-11-30', 85.4),
        weighIn('2026-12-07', 85.0),
        weighIn('2026-12-12', 84.6),
      ],
      calories: [calories('2026-12-07', 1700), calories('2026-12-08', 1800)],
    });

    expect(weightWeeks(data, TODAY, 3)).toEqual([
      {
        start: day('2026-12-07'),
        averageKg: 84.8,
        changeKg: -0.6,
        weighIns: 2,
        averageKcal: 1750,
        withinDays: 1,
        loggedDays: 2,
      },
      {
        start: day('2026-11-30'),
        averageKg: 85.4,
        changeKg: undefined,
        weighIns: 1,
        averageKcal: undefined,
        withinDays: 0,
        loggedDays: 0,
      },
    ]);
  });

  describe('weightMonths', () => {
    it('averages each month from the first weigh-in, newest first', () => {
      const data = aQuest({
        weighIns: [
          weighIn('2026-10-30', 87.0),
          weighIn('2026-11-02', 86.0),
          weighIn('2026-11-30', 85.0),
          weighIn('2026-12-12', 84.4),
        ],
        calories: [calories('2026-12-01', 1700), calories('2026-12-02', 1900)],
      });

      const months = weightMonths(data, TODAY);

      expect(months.map((m) => [m.start, m.averageKg, m.changeKg, m.weighIns])).toEqual([
        [day('2026-12-01'), 84.4, -1.1, 1],
        [day('2026-11-01'), 85.5, -1.5, 2],
        [day('2026-10-01'), 87.0, undefined, 1],
      ]);
      expect(months[0]).toMatchObject({ averageKcal: 1800, withinDays: 1, loggedDays: 2 });
    });

    it('skips a month without weigh-ins and is empty before the first', () => {
      const data = aQuest({
        weighIns: [weighIn('2026-10-10', 87.0), weighIn('2026-12-10', 85.0)],
      });

      expect(weightMonths(data, TODAY).map((m) => [m.start, m.changeKg])).toEqual([
        [day('2026-12-01'), undefined],
        [day('2026-10-01'), undefined],
      ]);
      expect(weightMonths(aQuest(), TODAY)).toEqual([]);
    });
  });

  describe('weightDays', () => {
    it('lists each day newest first, gaps included, up to today', () => {
      const data = aQuest({
        weighIns: [
          weighIn('2026-12-08', 85.0),
          weighIn('2026-12-10', 84.6),
          weighIn('2026-12-12', 84.8),
        ],
      });

      expect(weightDays(data, day('2026-12-09'), day('2026-12-31'), TODAY)).toEqual([
        { date: day('2026-12-12'), kg: 84.8, changeKg: 0.2, trendKg: 84.8, isLow: false },
        {
          date: day('2026-12-11'),
          kg: undefined,
          changeKg: undefined,
          trendKg: 84.8,
          isLow: false,
        },
        { date: day('2026-12-10'), kg: 84.6, changeKg: -0.4, trendKg: 84.8, isLow: false },
        { date: day('2026-12-09'), kg: undefined, changeKg: undefined, trendKg: 85, isLow: false },
      ]);
    });

    it('marks a weigh-in lighter than each of the 10 before it as a low', () => {
      const tenDays = Array.from({ length: 10 }, (_, i) =>
        weighIn(`2026-12-${String(i + 1).padStart(2, '0')}`, 86 - i * 0.1),
      );
      const data = aQuest({
        weighIns: [...tenDays, weighIn('2026-12-11', 85.0), weighIn('2026-12-12', 85.2)],
      });

      const [twelfth, eleventh, tenth] = weightDays(data, day('2026-12-10'), TODAY, TODAY);

      expect(eleventh?.isLow).toBe(true);
      expect(twelfth?.isLow).toBe(false);
      expect(tenth?.isLow).toBe(false);
    });
  });

  describe('goalPlan', () => {
    it('works out the pace a date needs', () => {
      // 4.8 kg in 15 weeks and 3 days.
      expect(goalPlan({ by: 'date', date: day('2027-03-31') }, 84.8, 80, TODAY)).toEqual({
        kgPerWeek: 0.31,
        kcalPerDay: 340,
        date: day('2027-03-31'),
      });
    });

    it('works out the date a pace reaches', () => {
      expect(goalPlan({ by: 'pace', kgPerWeek: 0.5 }, 84.8, 80, TODAY)).toEqual({
        kgPerWeek: 0.5,
        kcalPerDay: 550,
        date: day('2027-02-17'),
      });
    });
  });
});
