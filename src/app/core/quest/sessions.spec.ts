import {
  aCardio,
  aLift,
  aQuest,
  aRun,
  aTimed,
  day,
  planDay,
  withPlan,
} from '../../../testing/builders/quest';
import { toEntryId } from './defaults';
import { daySessions, paidSessionCount } from './sessions';

// Thursday 17 December 2026 is the first day of the flexible rules, and a run day in the default plan.
const thursday = day('2026-12-17');

describe('daySessions', () => {
  it('matches a planned session to one of the same activity', () => {
    const { planned, extras } = daySessions(
      aQuest({ workouts: [aRun('2026-12-17', 6)] }),
      thursday,
    );

    expect(planned).toEqual([expect.objectContaining({ index: 0, points: 60, isUnpaid: false })]);
    expect(planned[0]?.done?.km).toBe(6);
    expect(extras).toEqual([]);
  });

  it('lets something else stand in for a planned session: yoga instead of a run', () => {
    const { planned } = daySessions(
      aQuest({ workouts: [aTimed('2026-12-17', 'yoga', 35)] }),
      thursday,
    );

    expect(planned[0]?.done?.activity).toBe('yoga');
    expect(planned[0]?.points).toBe(60);
  });

  it('matches the same activity first, so an added session becomes an extra', () => {
    const yoga = aTimed('2026-12-17');
    const run = aRun('2026-12-17', 5);
    const { planned, extras } = daySessions(aQuest({ workouts: [yoga, run] }), thursday);

    expect(planned[0]?.done?.activity).toBe('run');
    expect(extras.map((e) => e.done?.activity)).toEqual(['yoga']);
    expect(extras[0]?.points).toBe(60);
  });

  it('holds two sessions planned on one day, cardio earning only once logged', () => {
    const data = withPlan(aQuest({ workouts: [aTimed('2026-12-17', 'yoga', 20)] }), {
      thu: [
        { activity: 'walk', amount: 8 },
        { activity: 'yoga', amount: 20 },
      ],
    });
    const { planned } = daySessions(data, thursday);

    expect(planned.map((r) => [r.planned?.activity, r.done?.activity, r.points])).toEqual([
      ['walk', undefined, 0],
      ['yoga', 'yoga', 60],
    ]);
  });

  it('pays a timed session only once it reaches its target time', () => {
    const short = daySessions(
      aQuest({ workouts: [aTimed('2026-12-17', 'pilates', 20)] }),
      thursday,
    );

    expect(short.planned[0]?.points).toBe(0);
  });

  it("uses your own activity's target time", () => {
    const spin = toEntryId('activity-spin');
    const data = aQuest({
      activities: [{ id: spin, name: 'Spin class', targetMinutes: 45 }],
      workouts: [aTimed('2026-12-17', spin, 40)],
    });

    expect(daySessions(data, thursday).planned[0]?.points).toBe(0);
  });

  it('scores cardio per km by kind: a walk earns less than a run', () => {
    const data = aQuest({ workouts: [aCardio('2026-12-17', 'walk', 10)] });

    expect(daySessions(data, thursday).planned[0]?.points).toBe(60);
  });

  it('pays the best 2 sessions a day and saves the rest with no points', () => {
    const data = aQuest({
      workouts: [aRun('2026-12-17', 3), aLift('2026-12-17'), aTimed('2026-12-17', 'yoga', 30)],
    });
    const { planned, extras } = daySessions(data, thursday);

    expect(planned[0]?.isUnpaid).toBe(true);
    expect(planned[0]?.points).toBe(0);
    expect(extras.map((e) => [e.done?.activity, e.points])).toEqual([
      ['chest-triceps', 60],
      ['yoga', 60],
    ]);
    expect(paidSessionCount(data, thursday)).toBe(2);
  });

  it('adds two runs on one day into one', () => {
    const data = aQuest({ workouts: [aRun('2026-12-17', 3), aRun('2026-12-17', 2.5)] });

    expect(daySessions(data, thursday).planned[0]?.done?.km).toBe(5.5);
  });

  it('counts a session on a rest day as an extra', () => {
    const sunday = day('2026-12-20');
    const { planned, extras } = daySessions(aQuest({ workouts: [aTimed('2026-12-20')] }), sunday);

    expect(planned).toEqual([]);
    expect(extras).toHaveLength(1);
  });

  it('keeps the old rules before the flexible days start: only the planned kind counts', () => {
    const saturday = day('2026-12-12');
    const data = aQuest({ workouts: [aTimed('2026-12-12'), aCardio('2026-12-12', 'walk', 5)] });

    expect(daySessions(data, saturday)).toEqual({
      planned: [expect.objectContaining({ done: undefined })],
      extras: [],
    });
  });

  it('keeps any lift counting on a lift day before the flexible days start', () => {
    const data = withPlan(aQuest({ workouts: [aLift('2026-12-12', 'back-biceps')] }), {
      sat: planDay('chest-triceps'),
    });

    expect(daySessions(data, day('2026-12-12')).planned[0]?.points).toBe(60);
  });
});
