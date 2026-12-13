import { aLift, aQuest, aRun, aSet, TODAY, weighIn } from '../../../../testing/builders/quest';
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

  it('shows the weight trend on the Weight card', () => {
    const vm = toGoalsVm(aQuest({ weighIns: [weighIn('2026-12-12', 84.6)] }), 'daily', TODAY);

    expect(vm.weight).toEqual({ value: '84.6 kg', sub: 'Weigh in to see your pace' });
    expect(toGoalsVm(aQuest(), 'daily', TODAY).weight.value).toBe('Weigh in');
  });

  it('shows the exercise count and a recent new best on the My lifts card', () => {
    const data = aQuest({
      workouts: [
        aLift('2026-11-30', 'chest-triceps', [aSet(70, 8)]),
        aLift('2026-12-07', 'chest-triceps', [aSet(72.5, 8)]),
      ],
    });

    expect(toGoalsVm(data, 'daily', TODAY).lifts).toEqual({
      value: '12 exercises',
      sub: 'New best · Bench press',
    });
    expect(toGoalsVm(aQuest(), 'daily', TODAY).lifts.sub).toBe(
      'Bests, history and what to lift next',
    );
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
