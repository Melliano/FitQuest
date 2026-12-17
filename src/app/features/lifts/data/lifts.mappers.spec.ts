import { aLift, aQuest, aSet, TODAY } from '../../../../testing/builders/quest';
import { parseLiftsFilter, toLiftsVm } from './lifts.mappers';

describe('lifts mappers', () => {
  it('lists one session’s exercises with their best set and target', () => {
    const data = aQuest({
      workouts: [
        aLift('2026-12-07', 'chest-triceps', [aSet(72.5, 8), aSet(0, 14, 'exercise-dips')]),
      ],
    });

    const vm = toLiftsVm(data, 'chest-triceps', TODAY);

    expect(vm.heading).toBe('Chest & triceps · 4 exercises');
    expect(vm.rows.map((r) => [r.name, r.detail, r.best])).toEqual([
      ['Bench press', 'Barbell · 3 × 8', '72.5 kg × 8'],
      ['Incline dumbbell press', 'Dumbbells · 3 × 10', '–'],
      ['Tricep pushdown', 'Cable · 3 × 12', '–'],
      ['Dips', 'Bodyweight · 3 × max', '14 reps'],
    ]);
  });

  it('shows the change over 8 weeks and a recent new best', () => {
    const data = aQuest({
      workouts: [
        aLift('2026-10-12', 'chest-triceps', [aSet(65, 8)]),
        aLift('2026-12-07', 'chest-triceps', [aSet(72.5, 8)]),
      ],
    });

    const [bench] = toLiftsVm(data, 'chest-triceps', TODAY).rows;

    expect(bench).toMatchObject({ trend: '▲ 7.5 kg in 8 weeks', trendTone: 'up', isNewBest: true });
  });

  it('shows weights in pounds when chosen', () => {
    const data = aQuest({
      settings: { ...aQuest().settings, units: { bodyWeight: 'kg', lifts: 'lb', distance: 'km' } },
      workouts: [aLift('2026-12-07', 'chest-triceps', [aSet(72.5, 8)])],
    });

    expect(toLiftsVm(data, 'chest-triceps', TODAY).rows[0]?.best).toBe('160 lb × 8');
  });

  it('adds up the big 3 once each has a best', () => {
    const data = aQuest({
      workouts: [
        aLift('2026-12-07', 'chest-triceps', [aSet(72.5, 8)]),
        aLift('2026-12-09', 'back-biceps', [aSet(140, 1, 'exercise-deadlift')]),
        aLift('2026-12-11', 'shoulders-legs', [aSet(115, 1, 'exercise-back-squat')]),
      ],
    });

    expect(toLiftsVm(data, 'all', TODAY).bigThree).toEqual({
      total: '346.8 kg',
      parts: 'Bench press 91.8 kg · Back squat 115 kg · Deadlift 140 kg',
    });
    expect(toLiftsVm(aQuest(), 'all', TODAY).bigThree).toBeUndefined();
  });

  it('reads the session filter from the URL', () => {
    expect(parseLiftsFilter('back-biceps')).toBe('back-biceps');
    expect(parseLiftsFilter('nonsense')).toBe('chest-triceps');
  });
});
