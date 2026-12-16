import { isLiftSession } from '@core/quest/activities';
import type { Exercise, Treat, WeekPlan } from '@core/models/quest.models';
import { paceText } from '@core/quest/pace';
import type { ValueRow } from '@shared/ui/value-list.models';
import { formatDayMonth, weekdays } from '@shared/util/dates';
import { formatNumber } from '@shared/util/format';
import { formatBodyWeight } from '@shared/util/units';
import { planSummary } from './plan.mappers';
import type { OnboardingStep } from './welcome.mappers';
import type { OnboardingDraft } from './welcome.models';

function plural(count: number, one: string, many: string): string {
  return `${formatNumber(count)} ${count === 1 ? one : many}`;
}

/** "92.4 kg → 85.0 kg · 0.5 kg a week", or "… · by 26 Mar". */
function weightText(draft: OnboardingDraft): string {
  const { weights, weightGoalAim: aim, bodyWeightUnit: unit } = draft;
  if (!weights) {
    return 'Not set yet';
  }
  const how =
    aim.by === 'pace'
      ? `${paceText(aim.kgPerWeek, unit)} a week`
      : `by ${formatDayMonth(aim.date)}`;
  return `${formatBodyWeight(weights.currentKg, unit)} → ${formatBodyWeight(weights.goalKg, unit)} · ${how}`;
}

/** "10 exercises on 3 days": the kept exercises for lift days in the plan. */
function liftsText(plan: WeekPlan, exercises: readonly Exercise[], draft: OnboardingDraft): string {
  const liftDays = weekdays()
    .flatMap((d) => plan[d])
    .map((s) => s.activity)
    .filter(isLiftSession);
  if (liftDays.length === 0) {
    return 'No lift days';
  }
  const kept = exercises.filter(
    (e) => draft.exerciseIds.includes(e.id) && e.sessions.some((s) => liftDays.includes(s)),
  );
  return `${plural(kept.length, 'exercise', 'exercises')} on ${plural(liftDays.length, 'day', 'days')}`;
}

/** "4 treats, from 800 pts". */
function treatsText(treats: readonly Treat[], draft: OnboardingDraft): string {
  const kept = treats.filter((t) => draft.treatIds.includes(t.id));
  const cheapest = Math.min(...kept.map((t) => t.cost));
  return kept.length === 0
    ? 'None yet'
    : `${plural(kept.length, 'treat', 'treats')}, from ${formatNumber(cheapest)} pts`;
}

/** The All set summary: one row per answer, each opening the step it came from. */
export function toReadyRows(
  draft: OnboardingDraft,
  exercises: readonly Exercise[],
  treats: readonly Treat[],
): readonly (ValueRow & { readonly id: OnboardingStep })[] {
  return [
    { id: '', label: 'Weight', value: weightText(draft), tone: draft.weights ? 'quest' : 'muted' },
    {
      id: 'calories',
      label: 'Calories',
      value: `${formatNumber(draft.calorieGoal)} kcal a day`,
      tone: 'quest',
    },
    {
      id: 'enjoy',
      label: 'Steps',
      value: draft.steps.on ? `${formatNumber(draft.steps.target)} a day` : 'Off',
      tone: draft.steps.on ? 'quest' : 'muted',
    },
    { id: 'plan', label: 'Week', value: planSummary(draft.plan), tone: 'quest' },
    { id: 'lifts', label: 'Lifts', value: liftsText(draft.plan, exercises, draft), tone: 'quest' },
    { id: 'treats', label: 'Treats', value: treatsText(treats, draft), tone: 'quest' },
  ];
}
