import { aLift, aQuest, aSet, calories, day } from '../../../testing/builders/quest';
import { DEFAULT_EXERCISES, DEFAULT_SETTINGS } from './defaults';
import { parseStoredQuest, toStoredQuest } from './quest.schema';

describe('quest storage schema', () => {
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

  it('moves version 2 data to version 3 with the starter exercises and no sets', () => {
    const parsed = parseStoredQuest(asVersion2());

    expect(parsed?.exercises).toEqual(DEFAULT_EXERCISES);
    expect(parsed?.workouts).toEqual([
      expect.objectContaining({ session: 'back-biceps', sets: [] }),
    ]);
    expect(parsed?.settings).toEqual(DEFAULT_SETTINGS);
  });

  it('moves version 1 data to version 3 with no past plans', () => {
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
      value: { version: 3, data: { ...aQuest(), calories: [{ date: '2026-13-07', kcal: 1600 }] } },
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
