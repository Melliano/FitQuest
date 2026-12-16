import {
  aCardio,
  aLift,
  aQuest,
  aRun,
  aTimed,
  calories,
  day,
} from '../../../testing/builders/quest';
import { isUntickable, restoreUnticked, untickMission } from './untick';

// The default plan: Saturday is a run day, Monday chest and triceps.
const saturday = day('2026-12-12');

describe('untickMission', () => {
  it("takes away the day's run, leaving other days and other workouts alone", () => {
    const run = aRun('2026-12-12', 5.2);
    const walk = aCardio('2026-12-12', 'walk', 2);
    const earlier = aRun('2026-12-10', 6);
    const data = aQuest({ workouts: [earlier, run, walk] });

    const { data: after, removed } = untickMission(data, 'session-0', saturday);

    expect(after.workouts).toEqual([earlier, walk]);
    expect(removed.workouts).toEqual([run]);
  });

  it('takes away a lift on a lift day', () => {
    const lift = aLift('2026-12-07');
    const { data } = untickMission(aQuest({ workouts: [lift] }), 'session-0', day('2026-12-07'));

    expect(data.workouts).toEqual([]);
  });

  it('takes away one session of several, by its row', () => {
    const run = aRun('2026-12-19');
    const yoga = aTimed('2026-12-19');
    const data = aQuest({ workouts: [run, yoga] });

    expect(untickMission(data, 'extra-0', day('2026-12-19')).data.workouts).toEqual([run]);
    expect(untickMission(data, 'session-0', day('2026-12-19')).data.workouts).toEqual([yoga]);
  });

  it("takes away the day's steps, and puts them back on Undo", () => {
    const data = aQuest({ steps: [{ date: saturday, steps: 11000 }] });
    const { data: after, removed } = untickMission(data, 'steps', saturday);

    expect(after.steps).toEqual([]);
    expect(restoreUnticked(after, removed)).toEqual(data);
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
    expect(['session-0', 'extra-1', 'log-calories', 'weigh-in', 'steps'].every(isUntickable)).toBe(
      true,
    );
    expect(isUntickable('within-calories')).toBe(false);
    expect(isUntickable('rest')).toBe(false);
  });
});
