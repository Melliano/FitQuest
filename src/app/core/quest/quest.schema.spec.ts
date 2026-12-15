import {
  aLift,
  aLiftInProgress,
  aQuest,
  aRunWeek,
  aSet,
  calories,
  day,
} from '../../../testing/builders/quest';
import { clockTime } from '@shared/util/clock-time';
import { DEFAULT_EXERCISES, DEFAULT_SETTINGS } from './defaults';
import { parseStoredQuest, toStoredQuest } from './quest.schema';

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
    const { settings, workouts, calories, weighIns, treats, redemptions } = aQuest({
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
    const { calorieGoal, startWeightKg, goalWeightKg, plan } = aQuest().settings;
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
    const { restDays, ...data } = aQuest({
      calories: [calories('2026-12-06'), calories('2026-12-07'), calories('2026-12-13')],
    });
    const version3 = { ...data, settings: { ...data.settings, reminders: onOffReminders } };
    const stored: unknown = JSON.parse(JSON.stringify({ version: 3, data: version3 }));

    expect(restDays).toEqual([]);
    expect(parseStoredQuest(stored)?.restDays).toEqual([day('2026-12-06'), day('2026-12-13')]);
  });

  it('moves version 5 data on, keeping reminders on or off with default times', () => {
    const data = aQuest();
    const version5 = { ...data, settings: { ...data.settings, reminders: onOffReminders } };
    const stored: unknown = JSON.parse(JSON.stringify({ version: 5, data: version5 }));

    expect(parseStoredQuest(stored)?.settings.reminders).toEqual({
      weighIn: { on: true, time: '08:00' },
      calories: { on: false, time: '21:30' },
      liftDay: { on: true, time: '07:00' },
    });
  });

  it('moves version 6 data on with nothing in progress', () => {
    const { liftsInProgress, ...version6 } = aQuest();
    const stored: unknown = JSON.parse(JSON.stringify({ version: 6, data: version6 }));

    expect(liftsInProgress).toEqual([]);
    expect(parseStoredQuest(stored)).toEqual(aQuest());
  });

  it('moves version 7 data on with no run distances planned', () => {
    const { runWeeks, ...version7 } = aQuest();
    const stored: unknown = JSON.parse(JSON.stringify({ version: 7, data: version7 }));

    expect(runWeeks).toEqual([]);
    expect(parseStoredQuest(stored)).toEqual(aQuest());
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
    const data = aQuest({ restDays: [day('2026-12-13')] });
    const { feedback, ...rest } = data.settings;
    const settingsV4 = { ...rest, reminders: { weighIn: true, calories: true, liftDay: false } };
    const stored: unknown = JSON.parse(
      JSON.stringify({ version: 4, data: { ...data, settings: settingsV4 } }),
    );

    expect(feedback).toEqual({ sounds: true, vibration: true });
    expect(parseStoredQuest(stored)).toEqual(data);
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
        pastPlans: [{ until: day('2026-12-09'), plan: { ...aQuest().settings.plan, mon: 'run' } }],
      },
    });

    expect(parseStoredQuest(JSON.parse(JSON.stringify(toStoredQuest(data))))).toEqual(data);
  });

  it.each([
    { name: 'nothing', value: undefined },
    { name: 'another version', value: { version: 99, data: aQuest() } },
    {
      name: 'a bad date',
      value: { version: 8, data: { ...aQuest(), calories: [{ date: '2026-13-07', kcal: 1600 }] } },
    },
    {
      name: 'a bad reminder time',
      value: {
        version: 8,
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
