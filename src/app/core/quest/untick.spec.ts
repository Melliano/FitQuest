import { aLift, aQuest, aRun, calories, day } from '../../../testing/builders/quest';
import { isUntickable, restoreUnticked, untickMission } from './untick';

// The default plan: Saturday is a run day, Monday chest and triceps.
const saturday = day('2026-12-12');

describe('untickMission', () => {
  it("takes away the day's run, leaving other days and other workouts alone", () => {
    const run = aRun('2026-12-12', 5.2);
    const walk = { ...aRun('2026-12-12', 2), activity: 'walk' as const };
    const earlier = aRun('2026-12-10', 6);
    const data = aQuest({ workouts: [earlier, run, walk] });

    const { data: after, removed } = untickMission(data, 'session', saturday);

    expect(after.workouts).toEqual([earlier, walk]);
    expect(removed.workouts).toEqual([run]);
  });

  it('takes away a lift on a lift day', () => {
    const lift = aLift('2026-12-07');
    const { data } = untickMission(aQuest({ workouts: [lift] }), 'session', day('2026-12-07'));

    expect(data.workouts).toEqual([]);
  });

  it("takes away the day's calories and weigh-in", () => {
    const data = aQuest({
      calories: [calories('2026-12-11'), calories('2026-12-12')],
      weighIns: [{ date: saturday, kg: 84.4 }],
    });

    expect(untickMission(data, 'log-calories', saturday).data.calories).toEqual([
      calories('2026-12-11'),
    ]);
    expect(untickMission(data, 'weigh-in', saturday).data.weighIns).toEqual([]);
  });

  it('puts back exactly what it took on Undo', () => {
    const data = aQuest({ workouts: [aRun('2026-12-12')], calories: [calories('2026-12-12')] });
    const { data: after, removed } = untickMission(data, 'log-calories', saturday);

    expect(restoreUnticked(after, removed)).toEqual(data);
  });

  it('only unticks missions that come from something logged', () => {
    expect(['session', 'log-calories', 'weigh-in'].every(isUntickable)).toBe(true);
    expect(isUntickable('within-calories')).toBe(false);
  });
});
