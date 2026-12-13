import { fieldsFor, toDraft, toPointsPreviewVm } from './log.mappers';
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
