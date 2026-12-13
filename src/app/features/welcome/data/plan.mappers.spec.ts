import { emptyQuest, toEntryId } from '@core/quest/defaults';
import {
  cycleDay,
  planSummary,
  presetOf,
  presetPlan,
  toggleExercise,
  toLiftGroups,
  toPlanRows,
} from './plan.mappers';

describe('plan mappers', () => {
  const { plan } = emptyQuest().settings;
  const { exercises } = emptyQuest();
  const bench = toEntryId('exercise-bench-press');
  const dips = toEntryId('exercise-dips');

  it('knows which preset a plan matches until a day is changed', () => {
    expect(presetOf(plan)).toBe('3-lifts-3-runs');
    expect(presetOf({ ...plan, sun: 'run' })).toBe('');
    expect(presetPlan('runs-only')?.mon).toBe('run');
    expect(presetPlan('nope')).toBeUndefined();
  });

  it('moves a tapped day on to its next session', () => {
    expect(cycleDay(plan, 'mon').mon).toBe('back-biceps');
    expect(cycleDay(plan, 'sat').sat).toBe('rest');
    expect(cycleDay(plan, 'sun').sun).toBe('chest-triceps');
    expect(cycleDay(plan, 'someday')).toBe(plan);
  });

  it('shows a row per day with rest days muted', () => {
    const rows = toPlanRows(plan);

    expect(rows[0]).toEqual({ id: 'mon', label: 'Mon', value: 'Chest & triceps', tone: 'quest' });
    expect(rows[6]).toEqual({ id: 'sun', label: 'Sun', value: 'Rest', tone: 'muted' });
  });

  it('sums up the week', () => {
    expect(planSummary(plan)).toBe('3 lifts · 3 runs · 1 rest');
    expect(planSummary({ ...plan, tue: 'rest', thu: 'rest', mon: 'run' })).toBe(
      '2 lifts · 2 runs · 3 rest',
    );
  });

  it('ticks and unticks an exercise', () => {
    expect(toggleExercise([bench, dips], exercises, 'exercise-dips')).toEqual([bench]);
    expect(toggleExercise([bench], exercises, 'exercise-dips')).toEqual([bench, dips]);
    expect(toggleExercise([bench], exercises, 'nope')).toEqual([bench]);
  });

  it('lists each lift day in the plan once, with its starter exercises', () => {
    const twice = { ...plan, sun: 'chest-triceps' } as const;

    const groups = toLiftGroups(twice, exercises, [bench]);

    expect(groups.map((g) => g.title)).toEqual([
      'Chest & triceps',
      'Back & biceps',
      'Shoulders & legs',
    ]);
    expect(groups[0]?.note).toBe('Mon, Sun · 1 picked');
    expect(groups[0]?.items[0]).toEqual({
      id: bench,
      label: 'Bench press',
      detail: 'Barbell · 3 × 8',
      checked: true,
    });
    expect(groups[0]?.items).toHaveLength(4);
  });

  it('has no lift days for a runs-only week', () => {
    expect(toLiftGroups(presetPlan('runs-only') ?? plan, exercises, [])).toEqual([]);
  });
});
