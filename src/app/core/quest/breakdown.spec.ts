import type { Redemption } from '@core/models/quest.models';
import { pointsBreakdown, pointsOnDay } from './breakdown';
import { toEntryId } from './defaults';
import { totalEarned } from './totals';
import {
  aLift,
  aQuest,
  aRun,
  calories,
  day,
  TODAY,
  weighIn,
} from '../../../testing/builders/quest';

function treat(date: string, cost: number): Redemption {
  return {
    id: toEntryId(`r-${date}`),
    treatId: toEntryId('treat-lie-in'),
    title: 'Lie-in Sunday',
    cost,
    date: day(date),
  };
}

describe('pointsBreakdown', () => {
  const data = aQuest({
    workouts: [aRun('2026-12-10', 5.2), aLift('2026-12-11', 'shoulders-legs')],
    calories: [calories('2026-12-10'), calories('2026-12-11')],
    weighIns: [weighIn('2026-12-09', 88)],
    redemptions: [treat('2026-12-06', 300), treat('2026-12-11', 200)],
  });

  it('adds up to the same total as the balance, less treats', () => {
    const breakdown = pointsBreakdown(data, TODAY);

    expect(breakdown.earned).toBe(totalEarned(data, TODAY));
    expect(breakdown.spent).toBe(500);
    expect(breakdown.balance).toBe(breakdown.earned - 500);
  });

  it('splits the points by kind, in a fixed order', () => {
    const { sources, earned } = pointsBreakdown(data, TODAY);

    expect(sources.map((s) => s.source)).toEqual([
      'missions',
      'bonuses',
      'weekly',
      'monthly',
      'milestones',
    ]);
    expect(sources.reduce((total, s) => total + s.points, 0)).toBe(earned);
    expect(sources[4]).toEqual({ source: 'milestones', points: 250, count: 1 });
  });

  it('lists every day from the first entry to today, newest first, with its bonus apart', () => {
    const { days, sources } = pointsBreakdown(data, TODAY);

    expect(days.map((d) => d.date)).toEqual([
      '2026-12-12',
      '2026-12-11',
      '2026-12-10',
      '2026-12-09',
    ]);
    const bonusDays = days.filter((d) => d.bonus > 0);
    expect(bonusDays.length).toBeGreaterThan(0);
    expect(bonusDays.length).toBe(sources[1]?.count);
    for (const d of days) {
      expect(d.total).toBe(d.missions + d.bonus);
    }
  });

  it('lists the milestones reached and the treats, newest first', () => {
    const breakdown = pointsBreakdown(data, TODAY);

    expect(breakdown.milestones.map((m) => m.id)).toEqual(['first-5k']);
    expect(breakdown.redemptions.map((r) => r.date)).toEqual(['2026-12-11', '2026-12-06']);
  });

  it('has no days before anything is logged', () => {
    const breakdown = pointsBreakdown(aQuest(), TODAY);

    expect(breakdown).toMatchObject({ earned: 0, spent: 0, balance: 0, days: [] });
  });

  it('gives one day on its own, as the day screen shows it', () => {
    const run = pointsOnDay(data, day('2026-12-10'), TODAY);

    expect(run.missions).toBeGreaterThanOrEqual(52);
    expect(run.goals.period).toBe('daily');
  });
});
