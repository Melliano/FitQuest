import { aLift, aQuest, calories } from '../../../testing/builders/quest';
import { parseStoredQuest, toStoredQuest } from './quest.schema';

describe('quest storage schema', () => {
  it('reads back what it saved', () => {
    const data = aQuest({ workouts: [aLift('2026-12-07')], calories: [calories('2026-12-07')] });

    const stored: unknown = JSON.parse(JSON.stringify(toStoredQuest(data)));

    expect(parseStoredQuest(stored)).toEqual(data);
  });

  it.each([
    { name: 'nothing', value: undefined },
    { name: 'another version', value: { version: 99, data: aQuest() } },
    {
      name: 'a bad date',
      value: { version: 1, data: { ...aQuest(), calories: [{ date: '2026-13-07', kcal: 1600 }] } },
    },
    {
      name: 'negative calories',
      value: toStoredQuest(aQuest({ calories: [calories('2026-12-07', -5)] })),
    },
  ])('rejects $name', ({ value }) => {
    expect(parseStoredQuest(value)).toBeUndefined();
  });
});
