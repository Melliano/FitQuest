import type {
  EntryId,
  Equipment,
  Exercise,
  LiftSession,
  QuestData,
  QuestSetup,
  Treat,
  WeightGoalAim,
} from '@core/models/quest.models';
import type { CheckItem } from '@shared/ui/check-list.models';
import { paceText } from '@core/quest/pace';
import { goalPlan } from '@core/quest/weight';
import type { IsoDate } from '@shared/models/iso-date.models';
import type { WeightUnit } from '@shared/models/units.models';
import type { SegmentOption } from '@shared/ui/segmented-switch.models';
import { addDays, formatDayMonth, formatShortDate, parseIsoDate } from '@shared/util/dates';
import { formatNumber } from '@shared/util/format';
import { bodyWeightFromInput, formatBodyWeight, formatWeightChange } from '@shared/util/units';
import type {
  OnboardingDraft,
  PacePlanVm,
  WelcomeFormValue,
  WelcomeWeights,
} from './welcome.models';

/** The steps, in order: each path is under /welcome. */
export const ONBOARDING_STEPS = [
  '',
  'pace',
  'calories',
  'enjoy',
  'plan',
  'lifts',
  'treats',
  'extras',
] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

/** The All set summary after the last step. It has no step number. */
export const READY_HREF = '/welcome/ready';

/** "/welcome/pace": where a step lives. */
export function stepHref(step: OnboardingStep): string {
  return step === '' ? '/welcome' : `/welcome/${step}`;
}

export const WELCOME_UNITS: readonly (SegmentOption & { readonly id: WeightUnit })[] = [
  { id: 'kg', label: 'kg' },
  { id: 'lb', label: 'lb' },
  { id: 'st', label: 'st & lb' },
];

export const AIMS: readonly (SegmentOption & { readonly id: WeightGoalAim['by'] })[] = [
  { id: 'pace', label: 'A pace' },
  { id: 'date', label: 'A date' },
];

/** Calorie goals to pick with one tap. Any other number can be typed. */
export const CALORIE_PICKS: readonly SegmentOption[] = [1500, 1750, 2000, 2250].map((kcal) => ({
  id: String(kcal),
  label: formatNumber(kcal),
}));

/** A new date goal starts this far ahead. */
const DEFAULT_WEEKS = 12;
const DAYS_PER_WEEK = 7;
const HARD_PACE = 0.75;

export function parseWeightUnit(id: string): WeightUnit | undefined {
  return WELCOME_UNITS.find((u) => u.id === id)?.id;
}

/**
 * Onboarding starts from what a new install has: 0.5 kg a week, 1,750 kcal a day, the 3 lifts and
 * 3 runs plan, every starter exercise and every starter treat.
 */
export function startDraft({ settings, exercises, treats }: QuestData): OnboardingDraft {
  return {
    bodyWeightUnit: settings.units.bodyWeight,
    weights: undefined,
    weightGoalAim: settings.weightGoalAim,
    calorieGoal: settings.calorieGoal,
    enjoy: ['lifting', 'run'],
    steps: settings.steps,
    plan: settings.plan,
    exerciseIds: exercises.filter((e) => !e.archived).map((e) => e.id),
    customExercises: [],
    treatIds: treats.map((t) => t.id),
    liftUnit: settings.units.lifts,
    distanceUnit: settings.units.distance,
    theme: settings.theme,
    reminders: settings.reminders,
  };
}

/** The picked ids with this one ticked or unticked. Ids not in `all` change nothing. */
export function togglePicked(
  picked: readonly EntryId[],
  all: readonly { readonly id: EntryId }[],
  id: string,
): readonly EntryId[] {
  const item = all.find((i) => i.id === id);
  if (!item) {
    return picked;
  }
  return picked.includes(item.id) ? picked.filter((i) => i !== item.id) : [...picked, item.id];
}

/** The treats to tick, cheapest first: "Lie-in Sunday", "800 pts". */
export function toTreatItems(
  treats: readonly Treat[],
  picked: readonly EntryId[],
): readonly CheckItem[] {
  return [...treats]
    .sort((a, b) => a.cost - b.cost)
    .map((t) => ({
      id: t.id,
      label: t.title,
      detail: `${formatNumber(t.cost)} pts`,
      checked: picked.includes(t.id),
    }));
}

function isPositive(value: number | null): value is number {
  return value !== null && Number.isFinite(value) && value > 0;
}

/** Both weights in kg, or undefined until both are typed in. */
export function toWelcomeWeights(
  form: WelcomeFormValue,
  unit: WeightUnit,
): WelcomeWeights | undefined {
  if (!isPositive(form.current) || !isPositive(form.goal)) {
    return undefined;
  }
  return {
    currentKg: bodyWeightFromInput(form.current, unit),
    goalKg: bodyWeightFromInput(form.goal, unit),
  };
}

/** A whole number of kcal, or undefined while it isn't one. */
export function toCalorieGoal(value: number | null): number | undefined {
  return isPositive(value) ? Math.round(value) : undefined;
}

/** A date aim for "A date": the typed date if it's after today, else 12 weeks on. */
export function dateAim(text: string, today: IsoDate): WeightGoalAim {
  const date = parseIsoDate(text);
  return {
    by: 'date',
    date: date !== undefined && date > today ? date : addDays(today, DEFAULT_WEEKS * DAYS_PER_WEEK),
  };
}

/** What the chosen pace or date means, once there are weights to work from. */
export function toPacePlanVm(draft: OnboardingDraft, today: IsoDate): PacePlanVm | undefined {
  const { weights, weightGoalAim: aim, bodyWeightUnit: unit } = draft;
  if (!weights) {
    return undefined;
  }
  const plan = goalPlan(aim, weights.currentKg, weights.goalKg, today);
  const goal = formatBodyWeight(weights.goalKg, unit);
  const kcal = `Roughly ${formatNumber(plan.kcalPerDay)} kcal a day below what you burn.`;
  if (aim.by === 'pace') {
    return {
      head: `At ${paceText(plan.kgPerWeek, unit)} a week`,
      main: `${goal} around ${formatShortDate(plan.date)}`,
      sub: plan.kgPerWeek >= HARD_PACE ? `${kcal} Hard to keep up while lifting heavy.` : kcal,
    };
  }
  return {
    head: `To reach ${goal} by ${formatDayMonth(plan.date)}`,
    main: `About ${formatWeightChange(plan.kgPerWeek, unit)} a week`,
    sub: kcal,
  };
}

/**
 * The exercises to choose from: the starter list, then the library, then any added during
 * onboarding. Each id once.
 */
export function exerciseChoices(
  starter: readonly Exercise[],
  library: readonly Exercise[],
  added: readonly Exercise[],
): readonly Exercise[] {
  const kept = starter.filter((e) => !e.archived);
  const extra = library.filter((e) => !kept.some((k) => k.id === e.id));
  return [...kept, ...extra, ...added];
}

/** A new exercise typed in on the lifts step: 3 × 10 to start, editable later in My lifts. */
export function customExercise(
  id: EntryId,
  name: string,
  session: LiftSession,
  equipment: Equipment,
): Exercise {
  const isBodyweight = equipment === 'bodyweight';
  return {
    id,
    name: name.trim(),
    sessions: [session],
    equipment,
    trackBy: isBodyweight ? 'reps' : 'weight',
    targetSets: 3,
    targetReps: 10,
    stepKg: isBodyweight || equipment === 'dumbbells' ? 1 : 2.5,
    archived: false,
  };
}

/** Everything to save, or undefined if the weights were never given. */
export function toSetup(
  draft: OnboardingDraft,
  choices: readonly Exercise[],
): QuestSetup | undefined {
  if (!draft.weights) {
    return undefined;
  }
  return {
    currentKg: draft.weights.currentKg,
    goalKg: draft.weights.goalKg,
    weightGoalAim: draft.weightGoalAim,
    calorieGoal: draft.calorieGoal,
    bodyWeightUnit: draft.bodyWeightUnit,
    plan: draft.plan,
    exercises: choices.filter((e) => draft.exerciseIds.includes(e.id)),
    treatIds: draft.treatIds,
    liftUnit: draft.liftUnit,
    distanceUnit: draft.distanceUnit,
    theme: draft.theme,
    reminders: draft.reminders,
    steps: draft.steps,
  };
}
