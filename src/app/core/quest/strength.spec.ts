import { aLift, aQuest, aSet, day } from '../../../testing/builders/quest';
import { DEFAULT_EXERCISES, toEntryId } from './defaults';
import {
  estimateOneRepMax,
  exerciseBests,
  exerciseSessions,
  newBestsOn,
  nextWeightHint,
} from './strength';

const BENCH = toEntryId('exercise-bench-press');
const DIPS = 'exercise-dips';

function starter(id: string) {
  const found = DEFAULT_EXERCISES.find((e) => e.id === id);
  if (!found) {
    throw new Error(`No exercise ${id}`);
  }
  return found;
}

describe('strength maths', () => {
  describe('estimateOneRepMax', () => {
    it.each([
      { kg: 72.5, reps: 8, expected: 91.8 },
      { kg: 77.5, reps: 5, expected: 90.4 },
      { kg: 100, reps: 1, expected: 100 },
      { kg: 60, reps: 13, expected: 0 },
      { kg: 0, reps: 10, expected: 0 },
    ])('gives $expected for $kg kg × $reps', ({ kg, reps, expected }) => {
      expect(estimateOneRepMax(kg, reps)).toBe(expected);
    });
  });

  it('groups an exercise’s sets by day, oldest first', () => {
    const data = aQuest({
      workouts: [
        aLift('2026-12-07', 'chest-triceps', [aSet(72.5, 8), aSet(30, 10, DIPS), aSet(72.5, 7)]),
        aLift('2026-11-30', 'chest-triceps', [aSet(70, 8)]),
      ],
    });

    const sessions = exerciseSessions(data, BENCH);

    expect(sessions.map((s) => s.date)).toEqual([day('2026-11-30'), day('2026-12-07')]);
    expect(sessions[1]).toMatchObject({ bestOneRepMax: 91.8, mostReps: 8 });
    expect(sessions[1]?.sets).toHaveLength(2);
  });

  it('finds the bests across every session', () => {
    const data = aQuest({
      workouts: [
        aLift('2026-11-16', 'chest-triceps', [aSet(80, 3), aSet(80, 2)]),
        aLift('2026-11-23', 'chest-triceps', [aSet(77.5, 5)]),
        aLift('2026-12-07', 'chest-triceps', [aSet(72.5, 8), aSet(50, 15)]),
      ],
    });

    const bests = exerciseBests(exerciseSessions(data, BENCH));

    expect(bests.oneRepMax).toEqual({ kg: 72.5, reps: 8, date: day('2026-12-07'), estimate: 91.8 });
    expect(bests.heaviest).toEqual({ kg: 80, reps: 3, date: day('2026-11-16') });
    expect(bests.mostReps).toEqual({ reps: 15, date: day('2026-12-07') });
    expect(bests.forReps.map((r) => r.best?.kg)).toEqual([80, 77.5, 72.5]);
  });

  it('has no bests before the first session', () => {
    expect(exerciseBests([])).toEqual({
      oneRepMax: undefined,
      heaviest: undefined,
      mostReps: undefined,
      forReps: [
        { reps: 3, best: undefined },
        { reps: 5, best: undefined },
        { reps: 8, best: undefined },
      ],
    });
  });

  describe('nextWeightHint', () => {
    const bench = starter('exercise-bench-press');

    it('adds the step when every target set hit the target reps', () => {
      const [last] = exerciseSessions(
        aQuest({
          workouts: [
            aLift(
              '2026-11-30',
              'chest-triceps',
              [70, 70, 70].map((kg) => aSet(kg, 8)),
            ),
          ],
        }),
        BENCH,
      );

      expect(nextWeightHint(bench, last)).toEqual({ kind: 'add', kg: 72.5, lastKg: 70 });
    });

    it('repeats the weight after a missed rep', () => {
      const [last] = exerciseSessions(
        aQuest({
          workouts: [
            aLift('2026-12-07', 'chest-triceps', [aSet(72.5, 8), aSet(72.5, 8), aSet(72.5, 7)]),
          ],
        }),
        BENCH,
      );

      expect(nextWeightHint(bench, last)).toEqual({ kind: 'repeat', kg: 72.5 });
    });

    it('aims for one more rep on a bodyweight exercise', () => {
      const [last] = exerciseSessions(
        aQuest({ workouts: [aLift('2026-12-07', 'chest-triceps', [aSet(0, 12, DIPS)])] }),
        toEntryId(DIPS),
      );

      expect(nextWeightHint(starter(DIPS), last)).toEqual({ kind: 'more-reps', lastReps: 12 });
    });

    it('says so the first time', () => {
      expect(nextWeightHint(bench, undefined)).toEqual({ kind: 'first-time' });
    });
  });

  describe('newBestsOn', () => {
    it('names exercises that beat every earlier day', () => {
      const data = aQuest({
        workouts: [
          aLift('2026-11-30', 'chest-triceps', [aSet(70, 8), aSet(0, 10, DIPS)]),
          aLift('2026-12-07', 'chest-triceps', [aSet(72.5, 8), aSet(0, 10, DIPS)]),
        ],
      });

      expect(newBestsOn(data, day('2026-12-07'))).toEqual([BENCH]);
    });

    it('does not count a first-ever session', () => {
      const data = aQuest({ workouts: [aLift('2026-12-07', 'chest-triceps', [aSet(72.5, 8)])] });

      expect(newBestsOn(data, day('2026-12-07'))).toEqual([]);
    });
  });
});
