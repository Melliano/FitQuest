import type { IsoDate } from '@shared/models/iso-date.models';
import type { DayPickerDayVm } from '@shared/ui/day-picker.models';
import type { CalorieRingVm } from '../ui/calorie-ring.models';
import type { WeekChartVm } from '../ui/week-chart.models';

export interface CaloriesVm {
  /** "Wed 16 Dec", or "Filling in Sat 12 Dec" for an earlier day. */
  readonly date: string;
  /** The day being shown and logged. */
  readonly day: IsoDate;
  readonly isToday: boolean;
  /** "Calories" for today, else "Sat 12 Dec": what the saved toast names. */
  readonly savedName: string;
  readonly days: readonly DayPickerDayVm[];
  /** Days in the last week with nothing logged, to jump to the first. */
  readonly missed: { readonly label: string; readonly first: IsoDate } | undefined;
  /** "Today's total from your food app", "Sat 12 Dec's total…". */
  readonly inputLabel: string;
  readonly ring: CalorieRingVm;
  /** "270 kcal left today", "120 kcal over today". */
  readonly status: string;
  readonly isOver: boolean;
  readonly reward: string;
  /** The day's total so far, to fill the input. */
  readonly loggedKcal: number | undefined;
  readonly chart: WeekChartVm;
}
