import { aQuest, aRun, TODAY, day } from '../../../../testing/builders/quest';
import { fieldsFor, toDayNote, toDraft, toLogDays, toPointsPreviewVm } from './log.mappers';
import type { LogFormValue } from './log.models';

function aForm(overrides: Partial<LogFormValue> = {}): LogFormValue {
  return {
    option: 'run',
    distanceKm: 5.2,
    time: '31:40',
    effort: 'steady',
    kcal: null,
    kg: null,
    ...overrides,
  };
}

describe('log mappers', () => {
  it.each([
    { option: 'cycle', fields: 'cardio' },
    { option: 'back-biceps', fields: 'lift' },
    { option: 'calories', fields: 'calories' },
    { option: 'weigh-in', fields: 'weigh-in' },
  ] as const)('shows $fields fields for $option', ({ option, fields }) => {
    expect(fieldsFor(option)).toBe(fields);
  });

  it('turns a run into a cardio entry', () => {
    expect(toDraft(aForm())).toEqual({
      kind: 'cardio',
      activity: 'run',
      distanceKm: 5.2,
      durationSeconds: 1900,
      effort: 'steady',
    });
  });

  it.each([
    { name: 'no distance', form: aForm({ distanceKm: null }) },
    { name: 'no time', form: aForm({ time: '' }) },
    { name: 'a bad time', form: aForm({ time: '31:99' }) },
    { name: 'no calories', form: aForm({ option: 'calories' }) },
    { name: 'a zero weight', form: aForm({ option: 'weigh-in', kg: 0 }) },
  ])('waits while there is $name', ({ form }) => {
    expect(toDraft(form)).toBeUndefined();
  });

  it('needs nothing but the session for a lift', () => {
    expect(toDraft(aForm({ option: 'shoulders-legs', distanceKm: null, time: '' }))).toEqual({
      kind: 'lift',
      session: 'shoulders-legs',
      effort: 'steady',
      sets: [],
    });
  });

  it('rounds calories and weight', () => {
    expect(toDraft(aForm({ option: 'calories', kcal: 1480.4 }))).toEqual({
      kind: 'calories',
      kcal: 1480,
    });
    expect(toDraft(aForm({ option: 'weigh-in', kg: 84.64 }))).toEqual({
      kind: 'weigh-in',
      kg: 84.6,
    });
  });

  it('formats the points preview', () => {
    const vm = toPointsPreviewVm({
      lines: [{ id: 'm', label: 'Run your first 5K', points: 250, isMilestone: true }],
      total: 302,
    });

    expect(vm).toEqual({
      lines: [{ id: 'm', label: 'Run your first 5K', points: '+250', isMilestone: true }],
      total: '+302 pts',
    });
  });
});

describe('toLogDays', () => {
  it('picks out planned days with nothing logged', () => {
    // Sat 5 → Sat 12 Dec: run, rest, chest, run, back, run, shoulders, today.
    const days = toLogDays(aQuest({ workouts: [aRun('2026-12-08')] }), TODAY);

    expect(days.map((d) => d.state)).toEqual([
      'missing',
      'open',
      'missing',
      'logged',
      'missing',
      'missing',
      'missing',
      'open',
    ]);
    expect(days[3]?.description).toBe('Tuesday 8 December, run, logged');
  });
});

describe('toDayNote', () => {
  it('says nothing for today', () => {
    expect(toDayNote(aQuest(), TODAY, TODAY)).toBeUndefined();
  });

  it('names the day and its plan', () => {
    expect(toDayNote(aQuest(), day('2026-12-10'), TODAY)).toEqual({
      title: 'Logging for Thu 10 Dec',
      detail: "The plan was run. It counts for Thu 10 Dec, as if you'd logged it on time.",
    });
  });

  it('warns that a second session that day adds no session points', () => {
    const note = toDayNote(aQuest({ workouts: [aRun('2026-12-10')] }), day('2026-12-10'), TODAY);

    expect(note?.detail).toContain('a day earns its session points once');
  });
});
