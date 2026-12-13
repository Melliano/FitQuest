import { fieldsFor, toDraft, toPointsPreviewVm } from './log.mappers';
import type { UnitSettings } from '@core/models/quest.models';
import type { LogFormValue } from './log.models';

const METRIC: UnitSettings = { bodyWeight: 'kg', lifts: 'kg', distance: 'km' };
const IMPERIAL: UnitSettings = { bodyWeight: 'st', lifts: 'lb', distance: 'mi' };

function aForm(overrides: Partial<LogFormValue> = {}): LogFormValue {
  return {
    option: 'run',
    distance: 5.2,
    time: '31:40',
    effort: 'steady',
    kcal: null,
    weight: null,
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
    expect(toDraft(aForm(), METRIC)).toEqual({
      kind: 'cardio',
      activity: 'run',
      distanceKm: 5.2,
      durationSeconds: 1900,
      effort: 'steady',
    });
  });

  it.each([
    { name: 'no distance', form: aForm({ distance: null }) },
    { name: 'no time', form: aForm({ time: '' }) },
    { name: 'a bad time', form: aForm({ time: '31:99' }) },
    { name: 'no calories', form: aForm({ option: 'calories' }) },
    { name: 'a zero weight', form: aForm({ option: 'weigh-in', weight: 0 }) },
  ])('waits while there is $name', ({ form }) => {
    expect(toDraft(form, METRIC)).toBeUndefined();
  });

  it('needs nothing but the session for a lift', () => {
    expect(toDraft(aForm({ option: 'shoulders-legs', distance: null, time: '' }), METRIC)).toEqual({
      kind: 'lift',
      session: 'shoulders-legs',
      effort: 'steady',
      sets: [],
    });
  });

  it('rounds calories and weight', () => {
    expect(toDraft(aForm({ option: 'calories', kcal: 1480.4 }), METRIC)).toEqual({
      kind: 'calories',
      kcal: 1480,
    });
    expect(toDraft(aForm({ option: 'weigh-in', weight: 84.64 }), METRIC)).toEqual({
      kind: 'weigh-in',
      kg: 84.6,
    });
  });

  it('saves miles and pounds in km and kg', () => {
    expect(toDraft(aForm({ distance: 3.1 }), IMPERIAL)).toMatchObject({ distanceKm: 4.99 });
    expect(toDraft(aForm({ option: 'weigh-in', weight: 186.5 }), IMPERIAL)).toEqual({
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
