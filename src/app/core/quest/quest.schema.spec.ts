import { aLift, aQuest, calories, day } from '../../../testing/builders/quest';
import { parseStoredQuest, toStoredQuest } from './quest.schema';

describe('quest storage schema', () => {
  it('reads back what it saved', () => {
    const data = aQuest({ workouts: [aLift('2026-12-07')], calories: [calories('2026-12-07')] });

    const stored: unknown = JSON.parse(JSON.stringify(toStoredQuest(data)));

    expect(parseStoredQuest(stored)).toEqual(data);
  });

  it('moves version 1 data to version 2 with no past plans', () => {
    const { calorieGoal, startWeightKg, goalWeightKg, plan } = aQuest().settings;
    const settingsV1 = { calorieGoal, startWeightKg, goalWeightKg, plan };
    const stored: unknown = JSON.parse(
      JSON.stringify({ version: 1, data: { ...aQuest(), settings: settingsV1 } }),
    );

    expect(parseStoredQuest(stored)?.settings.pastPlans).toEqual([]);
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
      value: { version: 2, data: { ...aQuest(), calories: [{ date: '2026-13-07', kcal: 1600 }] } },
    },
    {
      name: 'negative calories',
      value: toStoredQuest(aQuest({ calories: [calories('2026-12-07', -5)] })),
    },
  ])('rejects $name', ({ value }) => {
    expect(parseStoredQuest(value)).toBeUndefined();
  });
});
