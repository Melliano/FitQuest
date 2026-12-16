import type { PlanDay, QuestData, QuestSettings, WeekPlan } from '@core/models/quest.models';
import type { IsoDate, Weekday } from '@shared/models/iso-date.models';
import { weekdayOf, weekdays } from '@shared/util/dates';

/** The plan that applied on `day`: an earlier one for days before a change, else the current one. */
export function planOn(
  settings: Pick<QuestSettings, 'plan' | 'pastPlans'>,
  day: IsoDate,
): WeekPlan {
  return settings.pastPlans.find((past) => day < past.until)?.plan ?? settings.plan;
}

/** The sessions planned for `day`, by the plan in force then. None on a rest day. */
export function sessionsOn(
  settings: Pick<QuestSettings, 'plan' | 'pastPlans'>,
  day: IsoDate,
): PlanDay {
  return planOn(settings, day)[weekdayOf(day)];
}

export function samePlanDay(a: PlanDay, b: PlanDay): boolean {
  return (
    a.length === b.length &&
    a.every((s, i) => s.activity === b.at(i)?.activity && s.amount === b.at(i)?.amount)
  );
}

export function samePlan(a: WeekPlan, b: WeekPlan): boolean {
  return weekdays().every((day) => samePlanDay(a[day], b[day]));
}

/** Changes one weekday's sessions, as the day sheet does. */
export function setPlanDay(plan: WeekPlan, weekday: Weekday, day: PlanDay): WeekPlan {
  return { ...plan, [weekday]: day };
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
