import { aQuest, calories, day, TODAY } from '../../../../testing/builders/quest';
import { toCaloriesVm } from './calories.mappers';

describe('toCaloriesVm', () => {
  it('shows what is left of the goal today', () => {
    const vm = toCaloriesVm(aQuest({ calories: [calories('2026-12-12', 1480)] }), TODAY);

    expect(vm.status).toBe('270 kcal left today');
    expect(vm.ring).toMatchObject({
      value: '1,480',
      caption: 'of 1,750 kcal',
      percent: 85,
      isOver: false,
    });
    expect(vm.loggedKcal).toBe(1480);
  });

  it('says how far over the goal today is', () => {
    const vm = toCaloriesVm(aQuest({ calories: [calories('2026-12-12', 1900)] }), TODAY);

    expect(vm.status).toBe('150 kcal over today');
    expect(vm.isOver).toBe(true);
  });

  it('prompts to log when nothing is logged', () => {
    const vm = toCaloriesVm(aQuest(), TODAY);

    expect(vm.status).toBe('Nothing logged yet today');
    expect(vm.chart.label).toBe('No calories logged this week yet');
  });

  it('colours the week by whether each day was within the goal', () => {
    const vm = toCaloriesVm(
      aQuest({
        calories: [
          calories('2026-12-07', 1690),
          calories('2026-12-09', 1910),
          calories('2026-12-12', 1480),
        ],
      }),
      TODAY,
    );

    expect(vm.chart.bars.map((b) => b.state)).toEqual([
      'within',
      'empty',
      'over',
      'empty',
      'empty',
      'today',
      'empty',
    ]);
    expect(vm.chart.summary).toBe('1 of 2 days within');
    expect(vm.chart.label).toBe('Daily calories this week: Mon 1,690, Wed 1,910, Sat 1,480 so far');
  });

  it('offers the last 7 days and points out the ones not logged', () => {
    const vm = toCaloriesVm(
      aQuest({ calories: [calories('2026-12-10', 1600), calories('2026-12-11', 1900)] }),
      TODAY,
    );

    expect(vm.days.map((d) => d.state)).toEqual([
      'missing',
      'missing',
      'missing',
      'missing',
      'missing',
      'logged',
      'over',
      'open',
    ]);
    expect(vm.days.at(-1)).toMatchObject({ label: 'Today', number: '12' });
    expect(vm.days[5]?.description).toBe('Thursday 10 December, 1,600 kcal');
    expect(vm.missed).toEqual({ label: '5 days not logged', first: '2026-12-05' });
  });

  it('shows an earlier day being filled in', () => {
    const vm = toCaloriesVm(aQuest(), TODAY, day('2026-12-10'));

    expect(vm).toMatchObject({
      date: 'Filling in Thu 10 Dec',
      isToday: false,
      savedName: 'Thu 10 Dec',
      status: 'Nothing logged for Thu 10 Dec',
      inputLabel: "Thu 10 Dec's total from your food app",
      reward: "Counts for Thu 10 Dec, as if you'd logged it on time",
    });
  });
});
