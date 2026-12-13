import { aLift, aQuest, aSet, TODAY } from '../../../../testing/builders/quest';
import { parseHistoryRange, toExerciseHistoryVm } from './exercise-history.mappers';

const BENCH = aQuest({
  workouts: [
    aLift('2026-10-12', 'chest-triceps', [aSet(65, 8), aSet(65, 8)]),
    aLift('2026-11-23', 'chest-triceps', [aSet(77.5, 5), aSet(77.5, 4), aSet(75, 4)]),
    aLift('2026-12-07', 'chest-triceps', [aSet(72.5, 8), aSet(72.5, 8), aSet(72.5, 7)]),
  ],
});

describe('exercise history mappers', () => {
  it('shows the best estimated 1-rep max and how it moved', () => {
    const vm = toExerciseHistoryVm(BENCH, 'exercise-bench-press', '8w', TODAY);

    expect(vm).toMatchObject({
      name: 'Bench press',
      detail: 'Barbell · 3 × 8 · Chest & triceps',
      heroLabel: 'Estimated 1-rep max',
      hero: '91.8 kg',
      trend: '▲ 9.5 kg in 8 weeks',
      trendTone: 'up',
      scoreLabel: 'Est. 1RM',
    });
    expect(vm?.chart?.xLabels).toEqual(['23 Nov', '7 Dec']);
  });

  it('counts the trend from the first session over all time', () => {
    const vm = toExerciseHistoryVm(BENCH, 'exercise-bench-press', 'all', TODAY);

    expect(vm?.trend).toBe('▲ 9.5 kg since 12 Oct');
    expect(vm?.chart?.xLabels).toEqual(['12 Oct', '7 Dec']);
  });

  it('lists personal bests and recent sessions, newest first', () => {
    const vm = toExerciseHistoryVm(BENCH, 'exercise-bench-press', '8w', TODAY);

    expect(vm?.bests).toEqual([
      { label: 'Heaviest', value: '77.5 kg', when: '× 5 · 23 Nov' },
      { label: '3 reps', value: '77.5 kg', when: '23 Nov' },
      { label: '5 reps', value: '77.5 kg', when: '23 Nov' },
      { label: '8 reps', value: '72.5 kg', when: '7 Dec' },
    ]);
    expect(vm?.sessions.map((s) => [s.date, s.sets, s.score, s.isBest])).toEqual([
      ['Mon 7 Dec', '72.5 kg × 8, 8, 7', '91.8', true],
      ['Mon 23 Nov', '77.5 kg × 5, 4 · 75 kg × 4', '90.4', false],
      ['Mon 12 Oct', '65 kg × 8, 8', '82.3', false],
    ]);
  });

  it('tracks reps for a bodyweight exercise', () => {
    const data = aQuest({
      workouts: [
        aLift('2026-12-07', 'chest-triceps', [
          aSet(0, 12, 'exercise-dips'),
          aSet(0, 9, 'exercise-dips'),
        ]),
      ],
    });

    const vm = toExerciseHistoryVm(data, 'exercise-dips', '8w', TODAY);

    expect(vm).toMatchObject({
      heroLabel: 'Most reps',
      hero: '12 reps',
      scoreLabel: 'Reps',
      chart: undefined,
    });
    expect(vm?.bests).toEqual([{ label: 'Most reps', value: '12', when: '7 Dec' }]);
    expect(vm?.sessions[0]?.sets).toBe('12, 9 reps');
  });

  it('shows nothing for an exercise that is not on the list', () => {
    expect(toExerciseHistoryVm(BENCH, 'exercise-nope', '8w', TODAY)).toBeUndefined();
    expect(parseHistoryRange('6m')).toBe('6m');
    expect(parseHistoryRange('1y')).toBeUndefined();
  });
});
