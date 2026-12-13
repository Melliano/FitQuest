import type { QuestData, QuestSettings, WeekPlan } from '@core/models/quest.models';
import type { IsoDate, Weekday } from '@shared/models/iso-date.models';
import { weekdays } from '@shared/util/dates';

/** The plan that applied on `day`: an earlier one for days before a change, else the current one. */
export function planOn(settings: QuestSettings, day: IsoDate): WeekPlan {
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

/** Moves one day's session to another day; the days in between shift along by one. */
export function moveSession(plan: WeekPlan, from: Weekday, to: Weekday): WeekPlan {
  const days = weekdays();
  const sessions = days.map((day) => plan[day]);
  const [moved] = sessions.splice(days.indexOf(from), 1);
  if (moved === undefined) {
    return plan;
  }
  sessions.splice(days.indexOf(to), 0, moved);
  return {
    mon: sessions[0] ?? plan.mon,
    tue: sessions[1] ?? plan.tue,
    wed: sessions[2] ?? plan.wed,
    thu: sessions[3] ?? plan.thu,
    fri: sessions[4] ?? plan.fri,
    sat: sessions[5] ?? plan.sat,
    sun: sessions[6] ?? plan.sun,
  };
}
