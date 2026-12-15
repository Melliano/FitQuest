import type { IsoDate } from '@shared/models/iso-date.models';
import type { LineChartVm } from '@shared/ui/line-chart.models';

/** How far back the weight chart goes. */
export type WeightRange = '4w' | '3m' | 'all';

export interface WeightStatVm {
  /** "Lost so far", "To go", "This week". */
  readonly label: string;
  readonly value: string;
  readonly sub: string;
}

/** The "If you keep this pace" card. */
export interface ProjectionVm {
  readonly head: string;
  readonly main: string;
  readonly sub: string;
}

/** The Weight page. */
export interface WeightVm {
  /** "84.8 kg", or "–" before the first weigh-in. */
  readonly trend: string;
  /** "▼ 0.4 kg a week (last 4 weeks)". */
  readonly pace: string;
  readonly chart: LineChartVm | undefined;
  readonly projection: ProjectionVm;
  readonly stats: readonly WeightStatVm[];
  /** What the weigh-in is typed in: "kg" or "lb". */
  readonly inputUnit: string;
  /** The last weigh-in, in the input unit, to start the weigh-in sheet from. */
  readonly lastInput: number | undefined;
}

/** What the weight history is grouped by. */
export type HistoryView = 'day' | 'week' | 'month';

export interface PeriodBarVm {
  readonly key: string;
  /** "−0.4". */
  readonly value: string;
  /** Share of the tallest bar, 0–100. */
  readonly height: number;
  readonly isGain: boolean;
  readonly isCurrent: boolean;
}

export interface PeriodRowVm {
  readonly key: string;
  /** The 1st of the month to show in the Day view when the row is tapped. */
  readonly month: IsoDate;
  /** "See each day in the week of 7 Dec". */
  readonly openLabel: string;
  /** "7 Dec" for a week, "December" for a month. */
  readonly label: string;
  /** "5 weigh-ins". */
  readonly weighIns: string;
  /** "84.8". */
  readonly average: string;
  /** "−0.4", or "–" without a period before. */
  readonly change: string;
  readonly isGain: boolean;
  /** "1,690", or "–" when no calories were logged. */
  readonly kcal: string;
  /** "4 of 6 within". */
  readonly within: string;
  /** This week or this month. */
  readonly isCurrent: boolean;
}

/** History grouped by week or by month: averages next to calories. */
export interface WeightPeriodsVm {
  /** "Change each week (kg)". */
  readonly heading: string;
  /** "Avg −0.3", or undefined with no changes yet. */
  readonly averageChange: string | undefined;
  /** "Week of" or "Month", over the first column. */
  readonly firstColumn: string;
  /** "Weeks" or "Months", naming the list for screen readers. */
  readonly listLabel: string;
  /** Oldest first, for the bar chart. */
  readonly bars: readonly PeriodBarVm[];
  /** "Weeks within 1,750 kcal on 5+ days: −0.4 kg on average. Other weeks: −0.2 kg." */
  readonly insight: string | undefined;
  /** Newest first. */
  readonly rows: readonly PeriodRowVm[];
  /** Shown when there are no rows. */
  readonly empty: string;
}

/** One day on History's Day view. */
export interface DayRowVm {
  readonly key: IsoDate;
  /** "Today" or "Mon". */
  readonly weekday: string;
  /** "14 Dec". */
  readonly date: string;
  /** "84.5", or undefined on a day without a weigh-in. */
  readonly weight: string | undefined;
  /** "−0.4" since the weigh-in before, or "–" for the first. */
  readonly change: string;
  readonly isGain: boolean;
  /** "trend 84.8", or "" before the first weigh-in. */
  readonly trend: string;
  /** Lighter than each of the 10 weigh-ins before it. */
  readonly isLow: boolean;
  /** Read out for the whole row: "Monday 14 December, 84.5 kg, down 0.4". */
  readonly label: string;
}

/** A Monday–Sunday week on the Day view, newest first. */
export interface DayWeekVm {
  readonly key: IsoDate;
  /** "This week" or "Week of 7 Dec". */
  readonly title: string;
  /** "5 of 7 days · avg 84.7". */
  readonly meta: string;
  readonly days: readonly DayRowVm[];
}

/** History's Day view: one month of weigh-ins. */
export interface WeightDaysVm {
  /** "December 2026". */
  readonly title: string;
  /** The months before and after, or undefined at either end. */
  readonly previous: IsoDate | undefined;
  readonly next: IsoDate | undefined;
  readonly chart: LineChartVm | undefined;
  /** Weighed in, Average, Lightest, Heaviest. */
  readonly stats: readonly WeightStatVm[];
  readonly weeks: readonly DayWeekVm[];
  /** "kg" or "lb". */
  readonly unit: string;
}

/** How the goal is aimed at, as typed. */
export type AimBy = 'date' | 'pace';

/** The weight goal form as typed, in the input unit. */
export interface WeightGoalFormValue {
  readonly goal: number | null;
  readonly by: AimBy;
  /** "2027-03-31". */
  readonly date: string;
  readonly kgPerWeek: number;
}

/** What the aim asks for. */
export interface GoalPlanVm {
  readonly head: string;
  readonly main: string;
  readonly sub: string;
}
