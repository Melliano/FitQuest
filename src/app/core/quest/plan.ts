import type { QuestData, QuestSettings, WeekPlan } from '@core/models/quest.models';
import type { IsoDate, Weekday } from '@shared/models/iso-date.models';
import { weekdays } from '@shared/util/dates';

/** The plan that applied on `day`: an earlier one for days before a change, else the current one. */
export function planOn(
  settings: Pick<QuestSettings, 'plan' | 'pastPlans'>,
  day: IsoDate,
): WeekPlan {
  return settings.pastPlans.find((past) => day < past.until)?.plan ?? settings.plan;
}

function samePlan(a: WeekPlan, b: WeekPlan): boolean {
  return weekdays().every((day) => a[day] === b[day]);
}

/**
 * Switches to `plan` from `today` on. The old plan is kept for the days before, so points
 * already earned don't move. Several changes on one day keep only the plan from before them.
 */
export function changePlan(data: QuestData, plan: WeekPlan, today: IsoDate): QuestData {
  const settings = data.settings;
  if (samePlan(settings.plan, plan)) {
    return data;
  }
  const alreadyChangedToday = settings.pastPlans.some((past) => past.until === today);
  const pastPlans = alreadyChangedToday
    ? settings.pastPlans
    : [...settings.pastPlans, { until: today, plan: settings.plan }];
  return { ...data, settings: { ...settings, plan, pastPlans } };
}

/** Swaps two days' sessions, as when one day is dragged onto another on Today. */
export function swapSessions(plan: WeekPlan, a: Weekday, b: Weekday): WeekPlan {
  return { ...plan, [a]: plan[b], [b]: plan[a] };
}
