import { emptyQuest, toEntryId } from '@core/quest/defaults';
import { EXERCISE_LIBRARY } from '@core/quest/exercise-library';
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
  customExercise,
  exerciseChoices,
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
      customExercises: [],
      treatIds: emptyQuest().treats.map((t) => t.id),
      liftUnit: 'kg',
      distanceUnit: 'km',
      theme: 'system',
      reminders: emptyQuest().settings.reminders,
      enjoy: ['lifting', 'run'],
      steps: emptyQuest().settings.steps,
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
    const choices = exerciseChoices(emptyQuest().exercises, EXERCISE_LIBRARY, []);
    const picked = { ...draft, exerciseIds: [toEntryId('exercise-pull-up')] };

    expect(toSetup({ ...draft, weights: undefined }, choices)).toBeUndefined();
    expect(toSetup(picked, choices)).toEqual({
      currentKg: 92.4,
      goalKg: 85,
      weightGoalAim: { by: 'pace', kgPerWeek: 0.5 },
      calorieGoal: 1750,
      bodyWeightUnit: 'kg',
      plan: draft.plan,
      exercises: [EXERCISE_LIBRARY.find((e) => e.name === 'Pull-up')],
      treatIds: draft.treatIds,
      liftUnit: 'kg',
      distanceUnit: 'km',
      theme: 'system',
      reminders: draft.reminders,
      steps: draft.steps,
    });
  });

  it('offers the starter list, then the library, then added exercises, each once', () => {
    const starter = emptyQuest().exercises;
    const added = customExercise(toEntryId('mine'), ' Hip thrust ', 'shoulders-legs', 'barbell');

    const choices = exerciseChoices(starter, [...EXERCISE_LIBRARY, ...starter], [added]);

    expect(choices).toHaveLength(starter.length + EXERCISE_LIBRARY.length + 1);
    expect(choices[0]).toBe(starter[0]);
    expect(choices.at(-1)).toMatchObject({ name: 'Hip thrust', sessions: ['shoulders-legs'] });
  });

  it('starts an added exercise at 3 × 10, counted in reps for bodyweight', () => {
    expect(customExercise(toEntryId('a'), 'Hip thrust', 'shoulders-legs', 'barbell')).toEqual({
      id: 'a',
      name: 'Hip thrust',
      sessions: ['shoulders-legs'],
      equipment: 'barbell',
      trackBy: 'weight',
      targetSets: 3,
      targetReps: 10,
      stepKg: 2.5,
      archived: false,
    });
    expect(customExercise(toEntryId('b'), 'Muscle-up', 'back-biceps', 'bodyweight')).toMatchObject({
      trackBy: 'reps',
      stepKg: 1,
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
