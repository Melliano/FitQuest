import { emptyQuest, toEntryId } from '@core/quest/defaults';
import { planDay } from '../../../../testing/builders/quest';
import {
  cycleDay,
  planSummary,
  presetOf,
  presetPlan,
  toLiftGroups,
  toPlanRows,
} from './plan.mappers';
import { enjoyLoop } from './enjoy.mappers';

describe('plan mappers', () => {
  const { plan } = emptyQuest().settings;
  const { exercises } = emptyQuest();
  const bench = toEntryId('exercise-bench-press');

  it('knows which preset a plan matches until a day is changed', () => {
    expect(presetOf(plan)).toBe('3-lifts-3-runs');
    expect(presetOf({ ...plan, sun: planDay('run') })).toBe('');
    expect(presetPlan('runs-only')?.mon).toEqual(planDay('run'));
    expect(presetPlan('nope')).toBeUndefined();
  });

  it('moves a tapped day on to its next session in the loop', () => {
    const loop = enjoyLoop(['lifting', 'run', 'yoga']);

    expect(cycleDay(plan, 'mon', loop).mon).toEqual(planDay('back-biceps'));
    expect(cycleDay(plan, 'sat', loop).sat).toEqual(planDay('yoga'));
    expect(cycleDay(plan, 'sun', loop).sun).toEqual(planDay('chest-triceps'));
    expect(cycleDay(plan, 'someday', loop)).toBe(plan);
  });

  it('shows a row per day with rest days muted', () => {
    const rows = toPlanRows(plan);

    expect(rows[0]).toEqual({ id: 'mon', label: 'Mon', value: 'Chest & triceps', tone: 'quest' });
    expect(rows[6]).toEqual({ id: 'sun', label: 'Sun', value: 'Rest', tone: 'muted' });
  });

  it('sums up the week', () => {
    expect(planSummary(plan)).toBe('3 lifts · 3 runs · 1 rest');
    expect(planSummary({ ...plan, tue: planDay(), thu: planDay(), mon: planDay('run') })).toBe(
      '2 lifts · 2 runs · 3 rest',
    );
  });

  it('lists each lift day in the plan once, with its starter exercises', () => {
    const twice = { ...plan, sun: planDay('chest-triceps') } as const;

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
