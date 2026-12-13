import { emptyQuest, toEntryId } from '@core/quest/defaults';
import { day, TODAY } from '../../../../testing/builders/quest';
import {
  dateAim,
  parseWeightUnit,
  startDraft,
  stepHref,
  toCalorieGoal,
  toPacePlanVm,
  togglePicked,
  toSetup,
  toTreatItems,
  toWelcomeWeights,
} from './welcome.mappers';
import type { OnboardingDraft } from './welcome.models';

describe('welcome mappers', () => {
  it('reads both weights back in kg', () => {
    expect(toWelcomeWeights({ current: 92.4, goal: 85 }, 'kg')).toEqual({
      currentKg: 92.4,
      goalKg: 85,
    });
    expect(toWelcomeWeights({ current: 200, goal: 180 }, 'lb')).toEqual({
      currentKg: 90.7,
      goalKg: 81.6,
    });
  });

  it('waits until both weights are typed in', () => {
    expect(toWelcomeWeights({ current: 92.4, goal: null }, 'kg')).toBeUndefined();
    expect(toWelcomeWeights({ current: 0, goal: 85 }, 'kg')).toBeUndefined();
  });

  it('knows the body weight units', () => {
    expect(parseWeightUnit('st')).toBe('st');
    expect(parseWeightUnit('stone')).toBeUndefined();
  });

  const draft: OnboardingDraft = {
    ...startDraft(emptyQuest()),
    weights: { currentKg: 92.4, goalKg: 85 },
  };

  it('starts from a new install’s defaults with no weights yet', () => {
    expect(startDraft(emptyQuest())).toEqual({
      bodyWeightUnit: 'kg',
      weights: undefined,
      weightGoalAim: { by: 'pace', kgPerWeek: 0.5 },
      calorieGoal: 1750,
      plan: emptyQuest().settings.plan,
      exerciseIds: emptyQuest().exercises.map((e) => e.id),
      treatIds: emptyQuest().treats.map((t) => t.id),
      liftUnit: 'kg',
      distanceUnit: 'km',
      theme: 'system',
      reminders: emptyQuest().settings.reminders,
    });
  });

  it('links each step under /welcome', () => {
    expect(stepHref('')).toBe('/welcome');
    expect(stepHref('calories')).toBe('/welcome/calories');
  });

  it('reads a calorie goal as a whole number', () => {
    expect(toCalorieGoal(1812.6)).toBe(1813);
    expect(toCalorieGoal(null)).toBeUndefined();
    expect(toCalorieGoal(0)).toBeUndefined();
  });

  it('takes a date after today, else 12 weeks on', () => {
    expect(dateAim('2027-03-31', TODAY)).toEqual({ by: 'date', date: day('2027-03-31') });
    expect(dateAim('2026-12-01', TODAY)).toEqual({ by: 'date', date: day('2027-03-06') });
  });

  it('says what the pace means once there are weights', () => {
    expect(toPacePlanVm({ ...draft, weights: undefined }, TODAY)).toBeUndefined();
    expect(toPacePlanVm(draft, TODAY)).toEqual({
      head: 'At 0.5 kg a week',
      main: '85.0 kg around Fri 26 Mar',
      sub: 'Roughly 550 kcal a day below what you burn.',
    });
  });

  it('turns the answers into one setup to save', () => {
    expect(toSetup({ ...draft, weights: undefined })).toBeUndefined();
    expect(toSetup(draft)).toEqual({
      currentKg: 92.4,
      goalKg: 85,
      weightGoalAim: { by: 'pace', kgPerWeek: 0.5 },
      calorieGoal: 1750,
      bodyWeightUnit: 'kg',
      plan: draft.plan,
      exerciseIds: draft.exerciseIds,
      treatIds: draft.treatIds,
      liftUnit: 'kg',
      distanceUnit: 'km',
      theme: 'system',
      reminders: draft.reminders,
    });
  });

  it('ticks and unticks a picked item', () => {
    const { exercises } = emptyQuest();
    const bench = toEntryId('exercise-bench-press');
    const dips = toEntryId('exercise-dips');

    expect(togglePicked([bench, dips], exercises, 'exercise-dips')).toEqual([bench]);
    expect(togglePicked([bench], exercises, 'exercise-dips')).toEqual([bench, dips]);
    expect(togglePicked([bench], exercises, 'nope')).toEqual([bench]);
  });

  it('lists the treats cheapest first with their cost', () => {
    const { treats } = emptyQuest();
    const lieIn = toEntryId('treat-lie-in');

    const items = toTreatItems([...treats].reverse(), [lieIn]);

    expect(items[0]).toEqual({
      id: lieIn,
      label: 'Lie-in Sunday',
      detail: '800 pts',
      checked: true,
    });
    expect(items[4]).toMatchObject({ label: 'Spa day', detail: '12,000 pts', checked: false });
  });
});
