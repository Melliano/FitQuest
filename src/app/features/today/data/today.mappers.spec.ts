import { pointsSummary } from '@core/quest/totals';
import {
  aLift,
  aLiftInProgress,
  aQuest,
  aRun,
  aRunWeek,
  calories,
  day,
  TODAY,
  weighIn,
  planDay,
} from '../../../../testing/builders/quest';
import { catchUp, missionDays, toSwapMessage, toTodayVm } from './today.mappers';

describe('toTodayVm', () => {
  function vm(data = aQuest()) {
    return toTodayVm(data, pointsSummary(data, TODAY), TODAY);
  }

  it("shows the day and today's missions from the plan, with the weigh-in", () => {
    const today = vm(aQuest({ workouts: [aRun('2026-12-12', 5.2, 1900)] }));

    expect(today.date).toBe('Sat 12 Dec');
    expect(today.missions.map((m) => [m.title, m.points, m.isDone])).toEqual([
      ['Run · 5.2 km', '+52', true],
      ["Log today's calories", '+10', false],
      ['Stay within 1,750 kcal', '+30', false],
      ['Weigh in', '0', false],
    ]);
  });

  it('links unfinished missions to Log with the right thing picked, and shows the weight card', () => {
    const today = vm(aQuest({ weighIns: [weighIn('2026-12-12', 84.4)] }));

    expect(today.missions.map((m) => [m.id, m.link])).toEqual([
      ['session-0', { path: '/today/log', queryParams: { activity: 'run' } }],
      ['log-calories', { path: '/today/log', queryParams: { activity: 'calories' } }],
      ['within-calories', { path: '/today/calories', queryParams: undefined }],
      ['weigh-in', undefined],
    ]);
    expect(today.weight?.trend).toBe('84.4 kg');
    expect(vm().weight).toBeUndefined();
  });

  it('opens Log on the weigh-in before weighing in', () => {
    expect(vm().missions.find((m) => m.id === 'weigh-in')?.link).toEqual({
      path: '/today/log',
      queryParams: { activity: 'weigh-in' },
    });
  });

  it("opens Log on the day's lift session, for the session and for a new best", () => {
    const data = aQuest();
    const lift = aQuest({
      settings: {
        ...data.settings,
        plan: { ...data.settings.plan, sat: planDay('chest-triceps') },
      },
    });
    const links = vm(lift)
      .missions.filter((m) => m.id === 'session-0' || m.id === 'new-best')
      .map((m) => m.link);

    expect(links).toEqual([
      { path: '/today/log', queryParams: { activity: 'chest-triceps' } },
      { path: '/today/log', queryParams: { activity: 'chest-triceps' } },
    ]);
  });

  it('shows a lift day left half logged as in progress, still opening Log to carry on', () => {
    const data = aQuest();
    const lift = aQuest({
      settings: {
        ...data.settings,
        plan: { ...data.settings.plan, sat: planDay('chest-triceps') },
      },
      liftsInProgress: [aLiftInProgress('2026-12-12', 2)],
    });

    const [session] = vm(lift).missions;

    expect(session).toMatchObject({
      detail: 'In progress · 2 of 3 sets ticked',
      isInProgress: true,
      isDone: false,
      link: { path: '/today/log', queryParams: { activity: 'chest-triceps' } },
    });
    expect(vm().missions.some((m) => m.isInProgress)).toBe(false);
  });

  it('makes a rest day a tap to mark rather than a link', () => {
    const data = aQuest();
    const rest = aQuest({
      settings: { ...data.settings, plan: { ...data.settings.plan, sat: planDay() } },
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
      link: { path: '/today/calories', queryParams: undefined },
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

  it('shows the distance run under a run day once done, and nothing before', () => {
    const today = vm(
      aQuest({ workouts: [aRun('2026-12-08', 5.2)], runWeeks: [aRunWeek('2026-12-07', 5, 0, 10)] }),
    );

    expect(today.week.map((d) => d.distance)).toEqual([
      undefined,
      '5.2 km',
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
    expect(today.week[5]?.description).toBe('Saturday, run, today');
    expect(today.missions[0]?.title).toBe('Run');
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
    expect(today.week[0]?.description).toBe('Monday, chest & triceps, done');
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

    expect(toSwapMessage(aQuest(), plan, { from: 'fri', to: 'sat' })).toBe(
      'Fri is now Run, Sat is Shoulders & legs',
    );
  });
});

describe('missionDays', () => {
  it('shows today and the 7 days before it, with a dot for each mission the bonus needs', () => {
    const data = aQuest({
      weighIns: [weighIn('2026-12-10', 85)],
      workouts: [aLift('2026-12-11', 'shoulders-legs')],
      calories: [calories('2026-12-11', 1600)],
    });

    const days = missionDays(data, TODAY);

    expect(days.map((d) => d.date)).toEqual([
      '2026-12-05',
      '2026-12-06',
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
    ]);
    expect(days.map((d) => [d.letter, d.number, d.isOpen, d.isToday]).slice(4)).toEqual([
      ['W', '9', false, false],
      ['T', '10', true, false],
      ['F', '11', false, false],
      ['S', '12', false, true],
    ]);
    expect(days[6]).toMatchObject({ percent: 100, isComplete: true });
    expect(days[7]).toMatchObject({ isComplete: false });
    expect(days[6]?.description).toBe('Friday 11 December, shoulders & legs, 3 of 3 done');
  });
});

describe('catchUp', () => {
  it('nudges about yesterday, naming what is still open', () => {
    const data = aQuest({ weighIns: [weighIn('2026-12-11', 85)] });

    expect(catchUp(data, TODAY)).toEqual({
      day: '2026-12-11',
      title: 'Forgot to tick yesterday?',
      detail: 'Shoulders & legs and calories are still open.',
    });
  });

  it('names the latest open day and counts the others, from the first day anything was logged', () => {
    const data = aQuest({
      weighIns: [weighIn('2026-12-08', 85)],
      workouts: [aLift('2026-12-11', 'shoulders-legs'), aRun('2026-12-10', 5, 1800)],
      calories: [calories('2026-12-11', 1600)],
    });

    expect(catchUp(data, TODAY)).toEqual({
      day: '2026-12-10',
      title: 'Forgot to tick Thursday?',
      detail: 'Calories is still open. 2 more days have some too.',
    });
  });

  it('says nothing for a new install or when every day is done', () => {
    expect(catchUp(aQuest(), TODAY)).toBeUndefined();
    expect(catchUp(aQuest({ weighIns: [weighIn(TODAY, 85)] }), TODAY)).toBeUndefined();
  });
});

describe('toTodayVm for an earlier day', () => {
  const data = aQuest({ weighIns: [weighIn('2026-12-08', 85)] });
  const earlier = toTodayVm(data, pointsSummary(data, TODAY), TODAY, day('2026-12-10'));

  it("shows that day's missions, named for it", () => {
    expect(earlier.isToday).toBe(false);
    expect(earlier.title).toBe("Thursday's missions");
    expect(earlier.date).toBe('Thu 10 Dec · 2 days ago');
    expect(earlier.missions.map((m) => m.title)).toEqual([
      'Run',
      'Log calories',
      'Stay within 1,750 kcal',
      'Weigh in',
    ]);
    expect(earlier.bonus.label).toBe('Clear all 3 on Thursday');
    expect(earlier.catchUp).toBeUndefined();
  });

  it('links its missions to Log and Calories with the day picked', () => {
    expect(earlier.missions.map((m) => m.link)).toEqual([
      { path: '/today/log', queryParams: { activity: 'run', day: '2026-12-10' } },
      { path: '/today/log', queryParams: { activity: 'calories', day: '2026-12-10' } },
      { path: '/today/calories', queryParams: { day: '2026-12-10' } },
      { path: '/today/log', queryParams: { activity: 'weigh-in', day: '2026-12-10' } },
    ]);
  });
});

describe('toTodayVm session actions', () => {
  const friday = day('2026-12-18');

  it('offers adding a session, and swapping the planned one while it is open', () => {
    const data = aQuest();

    expect(toTodayVm(data, pointsSummary(data, friday), friday).sessionActions).toEqual({
      addNote: 'Fri 18 Dec · 2 sessions a day earn points',
      swapNote: 'Instead of your shoulders & legs',
    });
  });

  it('only offers adding once every planned session is done', () => {
    const data = aQuest({ workouts: [aLift('2026-12-18', 'shoulders-legs')] });

    expect(toTodayVm(data, pointsSummary(data, friday), friday).sessionActions?.swapNote).toBe(
      undefined,
    );
  });

  it('lets only the planned session still open be held to swap it', () => {
    const data = aQuest();
    const missions = toTodayVm(data, pointsSummary(data, friday), friday).missions;

    expect(missions.filter((m) => m.canSwap).map((m) => m.title)).toEqual(['Shoulders & legs']);
  });

  it('offers neither on days scored before sessions were flexible', () => {
    expect(vm().sessionActions).toBe(undefined);
  });

  function vm(data = aQuest()) {
    return toTodayVm(data, pointsSummary(data, TODAY), TODAY);
  }
});
