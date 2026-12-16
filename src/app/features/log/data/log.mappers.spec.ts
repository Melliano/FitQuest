import {
  aQuest,
  aRun,
  aRunWeek,
  inImperial,
  TODAY,
  day,
  withPlan,
} from '../../../../testing/builders/quest';
import { toEntryId } from '@core/quest/defaults';
import {
  fieldsFor,
  parseLogOption,
  plannedDistanceInput,
  plannedMinutesInput,
  toDayNote,
  toDraft,
  toLogDays,
  toPointsPreviewVm,
  toRunPlanNote,
} from './log.mappers';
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
    minutes: null,
    steps: null,
    kcal: null,
    weight: null,
    ...overrides,
  };
}

describe('log mappers', () => {
  it.each([
    { option: 'cycle', fields: 'cardio' },
    { option: 'swim', fields: 'cardio' },
    { option: 'back-biceps', fields: 'lift' },
    { option: 'yoga', fields: 'timed' },
    { option: toEntryId('activity-spin'), fields: 'timed' },
    { option: 'steps', fields: 'steps' },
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

  it('turns yoga, or your own activity, into a timed session', () => {
    expect(toDraft(aForm({ option: 'yoga', minutes: 32.4 }), METRIC)).toEqual({
      kind: 'timed',
      activity: 'yoga',
      minutes: 32,
      effort: 'steady',
    });
    expect(toDraft(aForm({ option: 'pilates', minutes: null }), METRIC)).toBeUndefined();
  });

  it('turns a step count into steps', () => {
    expect(toDraft(aForm({ option: 'steps', steps: 10400 }), METRIC)).toEqual({
      kind: 'steps',
      steps: 10400,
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

describe('parseLogOption', () => {
  it('picks a known activity and ignores anything else', () => {
    const spin = toEntryId('activity-spin');
    const data = aQuest({ activities: [{ id: spin, name: 'Spin class', targetMinutes: 45 }] });

    expect(parseLogOption(data, 'calories')).toBe('calories');
    expect(parseLogOption(data, 'shoulders-legs')).toBe('shoulders-legs');
    expect(parseLogOption(data, 'yoga')).toBe('yoga');
    expect(parseLogOption(data, 'steps')).toBe('steps');
    expect(parseLogOption(data, 'activity-spin')).toBe(spin);
    expect(parseLogOption(data, 'activity-gone')).toBeUndefined();
    expect(parseLogOption(data, 'rest')).toBeUndefined();
    expect(parseLogOption(data, undefined)).toBeUndefined();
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

  it('says a second session that day counts too, up to 2 a day', () => {
    const note = toDayNote(aQuest({ workouts: [aRun('2026-12-10')] }), day('2026-12-10'), TODAY);

    expect(note?.detail).toContain('this one counts too, up to 2 sessions a day');
  });

  describe('run plan', () => {
    const planned = aQuest({ runWeeks: [aRunWeek('2026-12-07', 5, 6, 10)] });

    it("fills in the day's planned distance, in the units it's typed in", () => {
      expect(plannedDistanceInput(planned, TODAY, 'run')).toBe(10);
      expect(plannedDistanceInput(inImperial(planned), TODAY, 'run')).toBe(6.2);
      expect(plannedDistanceInput(aQuest(), TODAY, 'run')).toBeNull();
    });

    it("fills in another kind of cardio's distance, and a timed session's minutes", () => {
      const data = withPlan(aQuest(), {
        sat: [
          { activity: 'walk', amount: 8 },
          { activity: 'yoga', amount: 20 },
        ],
      });

      expect(plannedDistanceInput(data, TODAY, 'walk')).toBe(8);
      expect(plannedMinutesInput(data, TODAY, 'yoga')).toBe(20);
      expect(plannedMinutesInput(data, TODAY, 'pilates')).toBe(30);
    });

    it('says the distance came from the run plan', () => {
      expect(toRunPlanNote(planned, day('2026-12-10'))?.title).toBe('Your run plan says 6 km');
      expect(toRunPlanNote(planned, day('2026-12-09'))).toBeUndefined();
    });
  });
});
