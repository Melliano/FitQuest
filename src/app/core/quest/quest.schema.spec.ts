import {
  aLift,
  aLiftInProgress,
  aQuest,
  aRunWeek,
  aSet,
  aCardio,
  aTimed,
  calories,
  day,
  planDay,
} from '../../../testing/builders/quest';
import type { QuestData } from '@core/models/quest.models';
import { clockTime } from '@shared/util/clock-time';
import { DEFAULT_EXERCISES, DEFAULT_SETTINGS, toEntryId } from './defaults';
import { parseStoredQuest, toStoredQuest } from './quest.schema';

/** The default plan as versions 1 to 8 saved it: one session or 'rest' a day. */
const OLD_PLAN = {
  mon: 'chest-triceps',
  tue: 'run',
  wed: 'back-biceps',
  thu: 'run',
  fri: 'shoulders-legs',
  sat: 'run',
  sun: 'rest',
};

/** The data as version 8 saved it: the old plan, and no activities, steps or steps setting. */
function aQuestV8(overrides: Partial<QuestData> = {}) {
  const data = aQuest(overrides);
  const { exercises, workouts, calories, weighIns, treats, redemptions, restDays } = data;
  const { liftsInProgress, runWeeks, settings } = data;
  const { calorieGoal, startWeightKg, goalWeightKg, weightGoalAim, units, theme } = settings;
  const { reminders, feedback } = settings;
  return {
    settings: {
      ...{ calorieGoal, startWeightKg, goalWeightKg, weightGoalAim, units, theme, reminders },
      ...{ feedback, plan: OLD_PLAN, pastPlans: [] },
    },
    ...{ exercises, workouts, calories, weighIns, treats, redemptions, restDays },
    ...{ liftsInProgress, runWeeks },
  };
}

describe('quest storage schema', () => {
  /** Reminders as versions 3 to 5 saved them: on or off, no times. */
  const onOffReminders = { weighIn: true, calories: false, liftDay: true };

  it('reads back what it saved', () => {
    const data = aQuest({ workouts: [aLift('2026-12-07')], calories: [calories('2026-12-07')] });

    const stored: unknown = JSON.parse(JSON.stringify(toStoredQuest(data)));

    expect(parseStoredQuest(stored)).toEqual(data);
  });

  /** Version 2's shape: no exercise list, no sets, settings without units and the like. */
  function asVersion2(): unknown {
    const { settings, workouts, calories, weighIns, treats, redemptions } = aQuestV8({
      workouts: [aLift('2026-12-07', 'back-biceps')],
    });
    const { calorieGoal, startWeightKg, goalWeightKg, plan, pastPlans } = settings;
    return JSON.parse(
      JSON.stringify({
        version: 2,
        data: {
          settings: { calorieGoal, startWeightKg, goalWeightKg, plan, pastPlans },
          workouts: workouts.map((w) =>
            w.kind === 'lift'
              ? { id: w.id, kind: w.kind, date: w.date, session: w.session, effort: w.effort }
              : w,
          ),
          calories,
          weighIns,
          treats,
          redemptions,
        },
      }),
    );
  }

  it('moves version 2 data on with the starter exercises and no sets', () => {
    const parsed = parseStoredQuest(asVersion2());

    expect(parsed?.exercises).toEqual(DEFAULT_EXERCISES);
    expect(parsed?.workouts).toEqual([
      expect.objectContaining({ session: 'back-biceps', sets: [] }),
    ]);
    expect(parsed?.settings).toEqual({
      ...DEFAULT_SETTINGS,
      reminders: {
        weighIn: { on: false, time: '08:00' },
        calories: { on: false, time: '21:30' },
        liftDay: { on: false, time: '07:00' },
      },
    });
  });

  it('moves version 1 data on with no past plans', () => {
    const { calorieGoal, startWeightKg, goalWeightKg, plan } = aQuestV8().settings;
    const settingsV1 = { calorieGoal, startWeightKg, goalWeightKg, plan };
    const { workouts, calories, weighIns, treats, redemptions } = aQuest();
    const stored: unknown = JSON.parse(
      JSON.stringify({
        version: 1,
        data: { settings: settingsV1, workouts, calories, weighIns, treats, redemptions },
      }),
    );

    expect(parseStoredQuest(stored)?.settings.pastPlans).toEqual([]);
    expect(parseStoredQuest(stored)?.exercises).toEqual(DEFAULT_EXERCISES);
  });

  it('moves version 3 data on, marking rest days with calories logged so their points stay', () => {
    const { restDays, ...data } = aQuestV8({
      calories: [calories('2026-12-06'), calories('2026-12-07'), calories('2026-12-13')],
    });
    const version3 = { ...data, settings: { ...data.settings, reminders: onOffReminders } };
    const stored: unknown = JSON.parse(JSON.stringify({ version: 3, data: version3 }));

    expect(restDays).toEqual([]);
    expect(parseStoredQuest(stored)?.restDays).toEqual([day('2026-12-06'), day('2026-12-13')]);
  });

  it('moves version 5 data on, keeping reminders on or off with default times', () => {
    const data = aQuestV8();
    const version5 = { ...data, settings: { ...data.settings, reminders: onOffReminders } };
    const stored: unknown = JSON.parse(JSON.stringify({ version: 5, data: version5 }));

    expect(parseStoredQuest(stored)?.settings.reminders).toEqual({
      weighIn: { on: true, time: '08:00' },
      calories: { on: false, time: '21:30' },
      liftDay: { on: true, time: '07:00' },
    });
  });

  it('moves version 6 data on with nothing in progress', () => {
    const { liftsInProgress, ...version6 } = aQuestV8();
    const stored: unknown = JSON.parse(JSON.stringify({ version: 6, data: version6 }));

    expect(liftsInProgress).toEqual([]);
    expect(parseStoredQuest(stored)).toEqual(aQuest());
  });

  it('moves version 7 data on with no run distances planned', () => {
    const { runWeeks, ...version7 } = aQuestV8();
    const stored: unknown = JSON.parse(JSON.stringify({ version: 7, data: version7 }));

    expect(runWeeks).toEqual([]);
    expect(parseStoredQuest(stored)).toEqual(aQuest());
  });

  it('moves version 8 data on: one session a day becomes a list, rest none, steps on', () => {
    const version8 = {
      ...aQuestV8(),
      settings: {
        ...aQuestV8().settings,
        pastPlans: [{ until: '2026-12-09', plan: { ...OLD_PLAN, mon: 'run', tue: 'rest' } }],
      },
    };
    const stored: unknown = JSON.parse(JSON.stringify({ version: 8, data: version8 }));
    const parsed = parseStoredQuest(stored);

    expect(parsed?.settings.plan).toEqual(aQuest().settings.plan);
    expect(parsed?.settings.plan.sun).toEqual([]);
    expect(parsed?.settings.pastPlans).toEqual([
      {
        until: day('2026-12-09'),
        plan: { ...aQuest().settings.plan, mon: planDay('run'), tue: planDay() },
      },
    ]);
    expect(parsed?.settings.steps).toEqual({ on: true, target: 10000 });
    expect(parsed?.activities).toEqual([]);
    expect(parsed?.steps).toEqual([]);
  });

  it('reads back sessions of any kind, two in a day, your own activities and steps', () => {
    const data = aQuest({
      settings: {
        ...aQuest().settings,
        plan: {
          ...aQuest().settings.plan,
          tue: [{ activity: 'run', amount: 5 }, { activity: 'yoga' }],
          sun: [{ activity: toEntryId('activity-spin'), amount: 45 }],
        },
      },
      workouts: [
        aLift('2026-12-07'),
        aTimed('2026-12-08', 'pilates', 40),
        aCardio('2026-12-09', 'swim', 1.5),
      ],
      activities: [{ id: toEntryId('activity-spin'), name: 'Spin class', targetMinutes: 45 }],
      steps: [{ date: day('2026-12-08'), steps: 10400 }],
    });

    expect(parseStoredQuest(JSON.parse(JSON.stringify(toStoredQuest(data))))).toEqual(data);
  });

  it('reads back planned run distances', () => {
    const data = aQuest({ runWeeks: [aRunWeek('2026-12-14', 5, 0, 10.5)] });

    expect(parseStoredQuest(JSON.parse(JSON.stringify(toStoredQuest(data))))).toEqual(data);
  });

  it('reads back a lift day in progress, with a set not typed yet', () => {
    const progress = aLiftInProgress('2026-12-12');
    const [bench] = progress.exercises;
    const data = aQuest({
      liftsInProgress: [
        {
          ...progress,
          exercises: bench ? [{ ...bench, sets: [...bench.sets, { isDone: false }] }] : [],
        },
      ],
    });

    expect(parseStoredQuest(JSON.parse(JSON.stringify(toStoredQuest(data))))).toEqual(data);
  });

  it('reads back reminder times', () => {
    const data = aQuest();
    const reminders = {
      ...data.settings.reminders,
      liftDay: { on: true, time: clockTime('06:15') },
    };
    const changed = aQuest({ settings: { ...data.settings, reminders } });

    expect(parseStoredQuest(JSON.parse(JSON.stringify(toStoredQuest(changed))))).toEqual(changed);
  });

  it('moves version 4 data on with sounds and vibration on', () => {
    const data = aQuestV8({ restDays: [day('2026-12-13')] });
    const { feedback, ...rest } = data.settings;
    const settingsV4 = { ...rest, reminders: { weighIn: true, calories: true, liftDay: false } };
    const stored: unknown = JSON.parse(
      JSON.stringify({ version: 4, data: { ...data, settings: settingsV4 } }),
    );

    expect(feedback).toEqual({ sounds: true, vibration: true });
    expect(parseStoredQuest(stored)).toEqual(aQuest({ restDays: [day('2026-12-13')] }));
  });

  it('reads back sounds and vibration turned off', () => {
    const data = aQuest();
    const quiet = {
      ...data,
      settings: { ...data.settings, feedback: { sounds: false, vibration: false } },
    };

    expect(parseStoredQuest(JSON.parse(JSON.stringify(toStoredQuest(quiet))))).toEqual(quiet);
  });

  it('reads back rest days', () => {
    const data = aQuest({ restDays: [day('2026-12-13')] });

    expect(parseStoredQuest(JSON.parse(JSON.stringify(toStoredQuest(data))))).toEqual(data);
  });

  it('reads back sets, units and a goal date', () => {
    const data = aQuest({
      workouts: [aLift('2026-12-07', 'chest-triceps', [aSet(72.5, 8), aSet(72.5, 7)])],
      settings: {
        ...aQuest().settings,
        units: { bodyWeight: 'st', lifts: 'lb', distance: 'mi' },
        weightGoalAim: { by: 'date', date: day('2027-03-31') },
      },
    });

    expect(parseStoredQuest(JSON.parse(JSON.stringify(toStoredQuest(data))))).toEqual(data);
  });

  it('reads back past plans', () => {
    const data = aQuest({
      settings: {
        ...aQuest().settings,
        pastPlans: [
          { until: day('2026-12-09'), plan: { ...aQuest().settings.plan, mon: planDay('run') } },
        ],
      },
    });

    expect(parseStoredQuest(JSON.parse(JSON.stringify(toStoredQuest(data))))).toEqual(data);
  });

  it.each([
    { name: 'nothing', value: undefined },
    { name: 'another version', value: { version: 99, data: aQuest() } },
    {
      name: 'a bad date',
      value: { version: 9, data: { ...aQuest(), calories: [{ date: '2026-13-07', kcal: 1600 }] } },
    },
    {
      name: 'a bad reminder time',
      value: {
        version: 9,
        data: {
          ...aQuest(),
          settings: {
            ...aQuest().settings,
            reminders: { ...aQuest().settings.reminders, calories: { on: true, time: '25:00' } },
          },
        },
      },
    },
    {
      name: 'a set with no reps',
      value: toStoredQuest(
        aQuest({ workouts: [aLift('2026-12-07', 'chest-triceps', [aSet(60, 0)])] }),
      ),
    },
    {
      name: 'negative calories',
      value: toStoredQuest(aQuest({ calories: [calories('2026-12-07', -5)] })),
    },
  ])('rejects $name', ({ value }) => {
    expect(parseStoredQuest(value)).toBeUndefined();
  });
});
