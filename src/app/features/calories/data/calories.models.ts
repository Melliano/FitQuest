import type { CalorieRingVm } from '../ui/calorie-ring.models';
import type { WeekChartVm } from '../ui/week-chart.models';

export interface CaloriesVm {
  readonly date: string;
  readonly ring: CalorieRingVm;
  /** "270 kcal left today", "120 kcal over today". */
  readonly status: string;
  readonly isOver: boolean;
  readonly reward: string;
  /** Today's total so far, to fill the input. */
  readonly loggedKcal: number | undefined;
  readonly chart: WeekChartVm;
}
