import { aQuest, aRun, TODAY, weighIn } from '../../../../testing/builders/quest';
import { parseGoalPeriod, toGoalsVm } from './goals.mappers';

describe('goals mappers', () => {
  it.each([
    { value: 'monthly', period: 'monthly' },
    { value: 'milestone', period: 'milestone' },
    { value: 'yearly', period: 'weekly' },
    { value: undefined, period: 'weekly' },
  ])('opens $period for ?period=$value', ({ value, period }) => {
    expect(parseGoalPeriod(value)).toBe(period);
  });

  it('heads the week with its dates and bonus', () => {
    const vm = toGoalsVm(aQuest(), 'weekly', TODAY);

    expect(vm).toMatchObject({
      heading: 'This week',
      when: 'Mon 7 Dec – Sun 13 Dec',
      done: '0 of 5 done',
      bonus: 'All 5: +150 bonus',
    });
  });

  it('shows weight and change since the start weight', () => {
    const vm = toGoalsVm(aQuest({ weighIns: [weighIn('2026-12-12', 84.6)] }), 'daily', TODAY);

    expect(vm.weight).toBe('84.6 kg');
    expect(vm.change).toBe('−3.4');
    expect(vm.weightLabel).toBe('Weight · goal 80.0 kg');
  });

  it('shows how much milestones are worth in total', () => {
    expect(toGoalsVm(aQuest(), 'milestone', TODAY).bonus).toBe('Worth up to +2,550');
  });

  it('fills a finished goal and swaps its icon for a tick', () => {
    const vm = toGoalsVm(aQuest({ workouts: [aRun('2026-12-12', 5.2)] }), 'milestone', TODAY);

    expect(vm.goals[0]).toMatchObject({ title: 'Run your first 5K', isDone: true, percent: 100 });
    expect(vm.goals[1]).toMatchObject({ title: 'Run 10K in one go', isDone: false, percent: 52 });
  });
});
