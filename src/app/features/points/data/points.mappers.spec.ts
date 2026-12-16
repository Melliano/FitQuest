import type { Redemption } from '@core/models/quest.models';
import { pointsBreakdown, pointsOnDay } from '@core/quest/breakdown';
import { toEntryId } from '@core/quest/defaults';
import {
  aLift,
  aQuest,
  aRun,
  calories,
  day,
  TODAY,
  weighIn,
} from '../../../../testing/builders/quest';
import { toPointsDayVm, toPointsVm } from './points.mappers';

const lieIn: Redemption = {
  id: toEntryId('r-1'),
  treatId: toEntryId('treat-lie-in'),
  title: 'Lie-in Sunday',
  cost: 100,
  date: day('2026-12-06'),
};

// TODAY is Sat 12 Dec: this week began Mon 7 Dec.
const data = aQuest({
  workouts: [aRun('2026-12-03', 5.2), aRun('2026-12-10', 3), aLift('2026-12-11', 'shoulders-legs')],
  calories: [calories('2026-12-10'), calories('2026-12-11')],
  weighIns: [weighIn('2026-12-01', 88)],
  redemptions: [lieIn],
});

describe('toPointsVm', () => {
  it('shows the balance as earned less spent', () => {
    const breakdown = pointsBreakdown(data, TODAY);
    const vm = toPointsVm(breakdown, TODAY, 1);

    expect(vm).toMatchObject({
      earned: String(breakdown.earned),
      earnedLabel: 'earned since 1 Dec',
      spent: '100',
      balance: String(breakdown.earned - 100),
    });
  });

  it('lists where the points came from, opening Goals for weekly, monthly and milestones', () => {
    const vm = toPointsVm(pointsBreakdown(data, TODAY), TODAY, 1);

    expect(vm.sources.map((s) => [s.title, s.link, s.queryParams?.['period']])).toEqual([
      ['Daily missions', undefined, undefined],
      ['All-done bonuses', undefined, undefined],
      ['Weekly goals', '../goals', 'weekly'],
      ['Monthly goals', '../goals', 'monthly'],
      ['Milestones', '../goals', 'milestone'],
    ]);
    expect(vm.sources[4]?.detail).toBe('Run your first 5K +250');
  });

  it('shows this week day by day, newest first, and more weeks on asking', () => {
    const breakdown = pointsBreakdown(data, TODAY);
    const week = toPointsVm(breakdown, TODAY, 1);
    const two = toPointsVm(breakdown, TODAY, 2);

    expect(week.days.map((d) => d.id)).toEqual([
      '2026-12-12',
      '2026-12-11',
      '2026-12-10',
      '2026-12-09',
      '2026-12-08',
      '2026-12-07',
    ]);
    expect(week.days[0]).toMatchObject({ title: 'Today', link: '2026-12-12' });
    expect(week.days[2]).toMatchObject({
      title: 'Run',
      lead: { kind: 'date', top: 'THU', bottom: '10' },
    });
    expect(week.hasEarlier).toBe(true);
    expect(two.days.at(-1)?.id).toBe('2026-12-01');
    expect(two.hasEarlier).toBe(false);
  });

  it('lists the treats as spent', () => {
    const vm = toPointsVm(pointsBreakdown(data, TODAY), TODAY, 1);

    expect(vm.treats).toEqual([
      { id: 'r-1', title: 'Lie-in Sunday', detail: 'Sun 6 Dec', points: '−100', tone: 'spent' },
    ]);
  });
});

describe('toPointsDayVm', () => {
  it('lists the day mission by mission, with its total and the bonus', () => {
    const vm = toPointsDayVm(pointsOnDay(data, day('2026-12-10'), TODAY), TODAY);

    expect(vm.eyebrow).toBe('Thu 10 Dec');
    expect(vm.title).toBe('Thursday');
    expect(vm.missions[0]).toMatchObject({ title: 'Run · 3.0 km', points: '+30', isDone: true });
    expect(vm.bonus.title).toBe('Every mission done');
  });

  it('calls today Today', () => {
    expect(toPointsDayVm(pointsOnDay(data, TODAY, TODAY), TODAY).title).toBe('Today');
  });
});
