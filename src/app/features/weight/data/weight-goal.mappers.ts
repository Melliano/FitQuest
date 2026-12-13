import type { QuestData, WeightGoalAim } from '@core/models/quest.models';
import { goalPlan, trendOn, weeklyPace } from '@core/quest/weight';
import type { IsoDate } from '@shared/models/iso-date.models';
import type { WeightUnit } from '@shared/models/units.models';
import { addDays, formatDayMonth, formatShortDate, parseIsoDate } from '@shared/util/dates';
import { formatNumber } from '@shared/util/format';
import {
  bodyWeightFromInput,
  bodyWeightToInput,
  formatBodyWeight,
  formatWeightChange,
} from '@shared/util/units';
import type { GoalPlanVm, WeightGoalFormValue } from './weight.models';

/** The paces to choose from, in kg a week. */
export const PACES: readonly { readonly kgPerWeek: number; readonly label: string }[] = [
  { kgPerWeek: 0.25, label: 'Steady' },
  { kgPerWeek: 0.5, label: 'Moderate' },
  { kgPerWeek: 0.75, label: 'Faster' },
];
/** Faster than this is hard to keep up while lifting heavy. */
const HARD_PACE = 0.75;
/** A new date goal starts this far ahead. */
const DEFAULT_WEEKS = 12;
const DAYS_PER_WEEK = 7;

/** A pace: "0.25 kg" (kg keeps two decimals), or "0.6 lb". */
function paceText(kgPerWeek: number, unit: WeightUnit): string {
  return unit === 'kg' ? `${formatNumber(kgPerWeek)} kg` : formatWeightChange(kgPerWeek, unit);
}

/** "0.25 kg · Moderate": the pace choices, in the person's unit. */
export function paceOptions(
  unit: WeightUnit,
): readonly { readonly id: string; readonly label: string }[] {
  return PACES.map((p) => ({
    id: String(p.kgPerWeek),
    label: `${paceText(p.kgPerWeek, unit)} · ${p.label}`,
  }));
}

export function toWeightGoalForm(data: QuestData, today: IsoDate): WeightGoalFormValue {
  const { goalWeightKg, weightGoalAim: aim, units } = data.settings;
  return {
    goal: bodyWeightToInput(goalWeightKg, units.bodyWeight),
    by: aim.by,
    date: aim.by === 'date' ? aim.date : addDays(today, DEFAULT_WEEKS * DAYS_PER_WEEK),
    kgPerWeek: aim.by === 'pace' ? aim.kgPerWeek : (PACES[1]?.kgPerWeek ?? 0),
  };
}

/** The goal in kg and how it's aimed at, or undefined while the form isn't valid. */
export function toWeightGoal(
  form: WeightGoalFormValue,
  unit: WeightUnit,
  today: IsoDate,
): { readonly goalKg: number; readonly aim: WeightGoalAim } | undefined {
  if (form.goal === null || !Number.isFinite(form.goal) || form.goal <= 0) {
    return undefined;
  }
  const goalKg = bodyWeightFromInput(form.goal, unit);
  if (form.by === 'pace') {
    return { goalKg, aim: { by: 'pace', kgPerWeek: form.kgPerWeek } };
  }
  const date = parseIsoDate(form.date);
  return date !== undefined && date > today ? { goalKg, aim: { by: 'date', date } } : undefined;
}

export function toGoalPlanVm(
  data: QuestData,
  form: WeightGoalFormValue,
  today: IsoDate,
): GoalPlanVm | undefined {
  const unit = data.settings.units.bodyWeight;
  const goal = toWeightGoal(form, unit, today);
  if (goal === undefined) {
    return undefined;
  }
  const from = trendOn(data, today) ?? data.settings.startWeightKg;
  const plan = goalPlan(goal.aim, from, goal.goalKg, today);
  const goalText = formatBodyWeight(goal.goalKg, unit);
  const kcal = `Roughly ${formatNumber(plan.kcalPerDay)} kcal a day below what you burn.`;
  if (goal.aim.by === 'pace') {
    return {
      head: `At ${paceText(plan.kgPerWeek, unit)} a week`,
      main: `${goalText} around ${formatShortDate(plan.date)}`,
      sub: plan.kgPerWeek >= HARD_PACE ? `${kcal} Hard to keep up while lifting heavy.` : kcal,
    };
  }
  const pace = weeklyPace(data, today);
  const doing =
    pace === undefined || pace >= 0
      ? ''
      : ` You're losing ${formatWeightChange(-pace, unit)} a week, so ${-pace >= plan.kgPerWeek ? "you're on track" : "you'd need to speed up"}.`;
  return {
    head: `To reach ${goalText} by ${formatDayMonth(plan.date)}`,
    main: `About ${formatWeightChange(plan.kgPerWeek, unit)} a week`,
    sub: `${kcal}${doing}`,
  };
}
