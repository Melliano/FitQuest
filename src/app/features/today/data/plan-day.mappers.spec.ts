import { toEntryId } from '@core/quest/defaults';
import type { WeekPlanDayVm } from '../ui/week-plan.models';
import { aQuest, inImperial, planDay } from '../../../../testing/builders/quest';
import { steppedAmount, toPlanDayVm, withoutSession, withSession } from './plan-day.mappers';

function aWeekDay(weekday: WeekPlanDayVm['weekday'], canMove = true): WeekPlanDayVm {
  return {
    date: '2026-12-14',
    weekday,
    letter: 'M',
    tag: '',
    distance: undefined,
    session: '',
    state: 'upcoming',
    description: '',
    canMove,
  };
}

describe('toPlanDayVm', () => {
  const week = [aWeekDay('mon', false), aWeekDay('tue'), aWeekDay('sat')];

  it('lists the sessions with their minutes or distance, and the days it can swap with', () => {
    const day = [
      { activity: 'run' as const },
      { activity: 'yoga' as const },
      { activity: 'walk' as const, amount: 4 },
      { activity: 'chest-triceps' as const },
    ];
    const vm = toPlanDayVm(aQuest(), 'sat', day, week);

    expect(vm.title).toBe('Saturday');
    expect(vm.rows.map((r) => [r.name, r.amount, r.canStep])).toEqual([
      ['Run', 'Set in Run distances', false],
      ['Yoga', '30 min', true],
      ['Walk', '4 km', true],
      ['Chest & triceps', undefined, false],
    ]);
    expect(vm.warning).toBe('Only 2 sessions a day earn points');
    expect(vm.swapWith).toEqual([{ weekday: 'tue', label: 'Tue · Run' }]);
  });

  it('shows a day with no sessions as rest', () => {
    const vm = toPlanDayVm(aQuest(), 'sun', planDay(), week);

    expect(vm).toMatchObject({ isRest: true, rows: [], warning: undefined });
  });
});

describe('steppedAmount', () => {
  it('steps minutes by 5, not below 5', () => {
    const data = aQuest();

    expect(steppedAmount(data, planDay('yoga'), 0, 1)).toEqual([{ activity: 'yoga', amount: 35 }]);
    expect(steppedAmount(data, [{ activity: 'yoga', amount: 5 }], 0, -1)).toEqual([
      { activity: 'yoga', amount: 5 },
    ]);
  });

  it('starts an own activity from its target', () => {
    const spin = toEntryId('spin');
    const data = aQuest({ activities: [{ id: spin, name: 'Spin', targetMinutes: 45 }] });

    expect(steppedAmount(data, planDay(spin), 0, -1)).toEqual([{ activity: spin, amount: 40 }]);
  });

  it('steps a distance in the unit shown, back to any distance', () => {
    expect(steppedAmount(aQuest(), planDay('walk'), 0, 1)).toEqual([
      { activity: 'walk', amount: 5 },
    ]);
    const miles = steppedAmount(inImperial(aQuest()), planDay('walk'), 0, 1);
    expect(miles.at(0)?.amount).toBe(4.83);
    expect(steppedAmount(aQuest(), [{ activity: 'swim', amount: 0.5 }], 0, -1)).toEqual([
      { activity: 'swim' },
    ]);
  });

  it('leaves runs and lifts alone', () => {
    const day = planDay('run', 'back-biceps');

    expect(steppedAmount(aQuest(), day, 0, 1)).toEqual(day);
    expect(steppedAmount(aQuest(), day, 1, 1)).toEqual(day);
  });
});

describe('withSession and withoutSession', () => {
  it('adds at the end and removes by position', () => {
    expect(withSession(planDay('run'), 'yoga')).toEqual(planDay('run', 'yoga'));
    expect(withoutSession(planDay('run', 'yoga'), 0)).toEqual(planDay('yoga'));
  });
});
