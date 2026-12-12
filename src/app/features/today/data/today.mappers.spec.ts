import { pointsSummary } from '@core/quest/totals';
import { aLift, aQuest, aRun, calories, TODAY } from '../../../../testing/builders/quest';
import { toTodayVm } from './today.mappers';

describe('toTodayVm', () => {
  function vm(data = aQuest()) {
    return toTodayVm(data, pointsSummary(data, TODAY), TODAY);
  }

  it("shows the day and today's three missions from the plan", () => {
    const today = vm(aQuest({ workouts: [aRun('2026-12-12', 5.2, 1900)] }));

    expect(today.date).toBe('Sat 12 Dec');
    expect(today.missions.map((m) => [m.title, m.points, m.isDone])).toEqual([
      ['Run day · 5.2 km', '+52', true],
      ["Log today's calories", '+10', false],
      ['Stay within 1,750 kcal', '+30', false],
    ]);
  });

  it('shows the balance with thousands separators and the level', () => {
    const today = vm(aQuest({ workouts: [aRun('2026-12-12', 5.2)] }));

    expect(today.points).toBe('302');
    expect(today.level).toEqual({ label: 'Level 1', toNext: '198 pts to level 2', percent: 60 });
  });

  it('only shows a streak once there is one', () => {
    const none = vm();
    const two = vm(
      aQuest({
        workouts: [aRun('2026-12-10', 5), aLift('2026-12-11', 'shoulders-legs')],
        calories: [calories('2026-12-10'), calories('2026-12-11')],
      }),
    );

    expect(none.streak).toBeUndefined();
    expect(two.streak).toBe('2-day streak');
  });

  it('marks done, today and rest days in the week plan', () => {
    const today = vm(aQuest({ workouts: [aLift('2026-12-07')] }));

    expect(today.week.map((d) => d.state)).toEqual([
      'done',
      'missed',
      'missed',
      'missed',
      'missed',
      'today',
      'rest',
    ]);
    expect(today.week[0]?.description).toBe('Monday, chest tris, done');
    expect(today.weekSummary).toBe('3 lifts · 3 runs · 1 rest');
  });

  it('points at the cheapest treat not yet affordable', () => {
    expect(vm().nextTreat).toEqual({ title: 'Lie-in Sunday', cost: '800', toGo: '800 to go' });
  });

  it('counts goals done per period', () => {
    const today = vm(aQuest({ workouts: [aRun('2026-12-12', 5.2)] }));

    expect(today.periods.map((p) => `${p.label}: ${p.count}, ${p.note}`)).toEqual([
      'Today: 1 of 3, goals done',
      'This week: 0 of 5, Sun is rest',
      'December: 0 of 5, 19 days left',
    ]);
  });
});
