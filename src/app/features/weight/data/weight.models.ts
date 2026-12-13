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

export interface WeekBarVm {
  readonly key: string;
  /** "−0.4". */
  readonly value: string;
  /** Share of the tallest bar, 0–100. */
  readonly height: number;
  readonly isGain: boolean;
  readonly isThisWeek: boolean;
}

export interface WeekRowVm {
  readonly key: string;
  /** "7 Dec". */
  readonly week: string;
  /** "5 weigh-ins". */
  readonly weighIns: string;
  /** "84.8". */
  readonly average: string;
  /** "−0.4", or "–" without a week before. */
  readonly change: string;
  readonly isGain: boolean;
  /** "1,690", or "–" when no calories were logged. */
  readonly kcal: string;
  /** "4 of 6 within". */
  readonly within: string;
  readonly isThisWeek: boolean;
}

/** Week by week: weekly averages next to calories. */
export interface WeightWeeksVm {
  /** "Change each week (kg)". */
  readonly heading: string;
  /** "Avg −0.3", or undefined with no changes yet. */
  readonly averageChange: string | undefined;
  /** Oldest first, for the bar chart. */
  readonly bars: readonly WeekBarVm[];
  /** "Weeks within 1,750 kcal on 5+ days: −0.4 kg on average. Other weeks: −0.2 kg." */
  readonly insight: string | undefined;
  /** Newest first. */
  readonly rows: readonly WeekRowVm[];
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
