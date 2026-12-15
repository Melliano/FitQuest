import { toEntryId } from '@core/quest/defaults';
import { aLift, aLiftInProgress, aQuest, aSet, day } from '../../../../testing/builders/quest';
import {
  fromLiftProgress,
  toLiftProgress,
  addExercise,
  addSet,
  changeSet,
  removeExercise,
  startSession,
  toExerciseCardVm,
  toggleSet,
  toLiftSets,
  toPickerRows,
  toSuggestionRows,
} from './lift-log.mappers';
import type { ExerciseLogState } from './lift-log.models';

const BENCH_HIT = aLift('2026-12-07', 'chest-triceps', [
  aSet(72.5, 8),
  aSet(72.5, 8),
  aSet(72.5, 8),
]);

function bench(states: readonly ExerciseLogState[]): ExerciseLogState {
  const state = states.find((s) => s.exerciseId === 'exercise-bench-press');
  if (state === undefined) {
    throw new Error('No bench press');
  }
  return state;
}

describe('lift log mappers', () => {
  it('starts a session with its exercises and the target sets', () => {
    const states = startSession(aQuest(), 'chest-triceps');

    expect(states.map((s) => s.exerciseId)).toEqual([
      'exercise-bench-press',
      'exercise-incline-dumbbell-press',
      'exercise-tricep-pushdown',
      'exercise-dips',
    ]);
    expect(bench(states).rows).toEqual([
      { weight: null, reps: 8, isDone: false },
      { weight: null, reps: 8, isDone: false },
      { weight: null, reps: 8, isDone: false },
    ]);
    expect(states.at(-1)?.rows[0]).toEqual({ weight: 0, reps: 10, isDone: false });
  });

  it('fills in the next weight once the target was hit', () => {
    const states = startSession(aQuest({ workouts: [BENCH_HIT] }), 'chest-triceps');

    expect(bench(states).rows[0]?.weight).toBe(75);
  });

  it('fills in pounds when lifts are shown in pounds', () => {
    const data = aQuest({
      settings: { ...aQuest().settings, units: { bodyWeight: 'kg', lifts: 'lb', distance: 'km' } },
      workouts: [BENCH_HIT],
    });

    expect(bench(startSession(data, 'chest-triceps')).rows[0]?.weight).toBe(165);
  });

  it('changes, ticks and adds sets', () => {
    let state = bench(startSession(aQuest(), 'chest-triceps'));
    state = changeSet(state, { index: 0, field: 'weight', value: 70 });
    state = toggleSet(state, 0);
    state = addSet(state);

    expect(state.rows[0]).toEqual({ weight: 70, reps: 8, isDone: true });
    expect(state.rows).toHaveLength(4);
    expect(state.rows[3]).toEqual({ weight: null, reps: 8, isDone: false });
  });

  it('saves only the ticked sets, in kg', () => {
    const state: ExerciseLogState = {
      exerciseId: toEntryId('exercise-bench-press'),
      rows: [
        { weight: 165, reps: 8, isDone: true },
        { weight: 165, reps: 8, isDone: false },
        { weight: null, reps: 8, isDone: true },
        { weight: 165, reps: 0, isDone: true },
      ],
    };

    expect(toLiftSets([state], 'lb')).toEqual([
      { exerciseId: 'exercise-bench-press', kg: 74.84, reps: 8 },
    ]);
  });

  it('shows the last session, the hint and a new best on the card', () => {
    const data = aQuest({ workouts: [BENCH_HIT] });
    let state = bench(startSession(data, 'chest-triceps'));
    state = toggleSet(state, 0);

    expect(toExerciseCardVm(data, state, 'kg')).toMatchObject({
      name: 'Bench press',
      last: 'Last: 3 × 8 at 72.5 kg · best 1RM 91.8 kg',
      hint: 'You hit 3 × 8 last time, so try 75 kg today',
      weightLabel: 'kg',
      today: 'Est. 1RM today 95 kg',
      isNewBest: true,
      progress: '1 of 3 sets',
    });
  });

  it('counts reps for a bodyweight exercise the first time', () => {
    const data = aQuest();
    const dips = startSession(data, 'chest-triceps').at(-1);
    if (dips === undefined) {
      throw new Error('No dips');
    }

    expect(toExerciseCardVm(data, toggleSet(dips, 0), 'kg')).toMatchObject({
      last: 'First time',
      hint: undefined,
      weightLabel: 'Extra kg',
      today: 'Most reps 10',
      isNewBest: false,
    });
  });

  it('lists only the day’s exercises to pick and marks those already added', () => {
    const data = aQuest();
    const states = startSession(data, 'back-biceps');

    const rows = toPickerRows(data, 'back-biceps', states);

    expect(rows.map((r) => r.name)).toEqual([
      'Deadlift',
      'Lat pulldown',
      'Barbell row',
      'Bicep curl',
    ]);
    expect(rows.every((r) => r.isAdded)).toBe(true);
  });

  it('suggests common exercises for the day’s muscles that aren’t on the list', () => {
    const rows = toSuggestionRows(aQuest(), 'back-biceps');

    expect(rows.map((r) => r.name)).toEqual([
      'Pull-up',
      'Seated cable row',
      'Single-arm dumbbell row',
      'Romanian deadlift',
      'Face pull',
      'Barbell curl',
      'Hammer curl',
    ]);
    expect(rows[0]).toEqual({
      id: 'exercise-pull-up',
      name: 'Pull-up',
      meta: 'Bodyweight · 3 × max',
      isAdded: false,
    });
  });

  it('adds an exercise once and removes it', () => {
    const data = aQuest();
    const added = addExercise(data, [], 'exercise-back-squat');

    expect(added.map((s) => s.exerciseId)).toEqual(['exercise-back-squat']);
    expect(addExercise(data, added, 'exercise-back-squat')).toBe(added);
    expect(removeExercise(added, 'exercise-back-squat')).toEqual([]);
  });
});

describe('lift progress', () => {
  it('keeps the rows in kg, leaving out empty fields, and brings them back as typed', () => {
    const states: readonly ExerciseLogState[] = [
      {
        exerciseId: toEntryId('exercise-bench-press'),
        rows: [
          { weight: 160, reps: 8, isDone: true },
          { weight: null, reps: null, isDone: false },
        ],
      },
    ];

    const progress = toLiftProgress(day('2026-12-12'), 'chest-triceps', 'easy', states, 'lb');

    expect(progress.exercises[0]?.sets).toEqual([
      { kg: 72.57, reps: 8, isDone: true },
      { isDone: false },
    ]);
    expect(progress).toMatchObject({
      date: '2026-12-12',
      session: 'chest-triceps',
      effort: 'easy',
    });
    expect(fromLiftProgress(progress, 'lb')).toEqual(states);
  });

  it('shows kept kg in the chosen unit', () => {
    expect(fromLiftProgress(aLiftInProgress('2026-12-12', 1), 'kg')[0]?.rows[0]).toEqual({
      weight: 70,
      reps: 8,
      isDone: true,
    });
  });
});
