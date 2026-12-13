import type { WeekPlan } from '@core/models/quest.models';
import { planLabel } from '@core/quest/labels';
import type { IsoDate } from '@shared/models/iso-date.models';
import { weekdayOf, weekdays } from '@shared/util/dates';
import type { PlanEditorDayVm } from '../ui/plan-editor.models';

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function toPlanEditorDays(plan: WeekPlan, today: IsoDate): readonly PlanEditorDayVm[] {
  const todayWeekday = weekdayOf(today);
  return weekdays().map((weekday, index) => ({
    weekday,
    day: DAY_NAMES[index] ?? weekday,
    session: planLabel(plan[weekday]),
    isToday: weekday === todayWeekday,
  }));
}
