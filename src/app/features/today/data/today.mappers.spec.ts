import { pointsSummary } from '@core/quest/totals';
import { aLift, aQuest, aRun, calories, TODAY, weighIn } from '../../../../testing/builders/quest';
import { toSwapMessage, toTodayVm } from './today.mappers';

describe('toTodayVm', () => {
  function vm(data = aQuest()) {
    return toTodayVm(data, pointsSummary(data, TODAY), TODAY);
  }

  it("shows the day and today's missions from the plan, with the weigh-in", () => {
    const today = vm(aQuest({ workouts: [aRun('2026-12-12', 5.2, 1900)] }));

    expect(today.date).toBe('Sat 12 Dec');
    expect(today.missions.map((m) => [m.title, m.points, m.isDone])).toEqual([
      ['Run day · 5.2 km', '+52', true],
      ["Log today's calories", '+10', false],
      ['Stay within 1,750 kcal', '+30', false],
      ['Weigh in', '0', false],
    ]);
  });

  it('links unfinished missions to where they are done, and shows the weight card', () => {
    const today = vm(aQuest({ weighIns: [weighIn('2026-12-12', 84.4)] }));

    expect(today.missions.map((m) => [m.id, m.link])).toEqual([
      ['session', '/today/log'],
      ['log-calories', '/today/log'],
      ['within-calories', '/today/calories'],
      ['weigh-in', undefined],
    ]);
    expect(today.weight?.trend).toBe('84.4 kg');
    expect(vm().weight).toBeUndefined();
  });

  it('makes a rest day a tap to mark rather than a link', () => {
    const data = aQuest();
    const rest = aQuest({
      settings: { ...data.settings, plan: { ...data.settings.plan, sat: 'rest' } },
    });

    const [session] = vm(rest).missions;

    expect(session).toMatchObject({ title: 'Rest day', isDone: false, isRestToggle: true });
    expect(session?.link).toBeUndefined();
    expect(vm().missions[0]?.isRestToggle).toBe(false);
  });

  it('links staying within calories to Calories once calories are logged too', () => {
    const today = vm(aQuest({ calories: [calories('2026-12-12', 2100)] }));

    expect(today.missions.find((m) => m.id === 'within-calories')).toMatchObject({
      detail: '350 kcal over',
      link: '/today/calories',
    });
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
    // Today is Saturday: only it and Sunday can still be moved.
    expect(today.week.map((d) => d.canMove)).toEqual([
      false,
      false,
      false,
      false,
      false,
      true,
      true,
    ]);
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

describe('toSwapMessage', () => {
  it('says what each day holds now', () => {
    const plan = aQuest().settings.plan;

    expect(toSwapMessage(plan, { from: 'fri', to: 'sat' })).toBe(
      'Fri is now Run, Sat is Shoulders & legs',
    );
  });
});
