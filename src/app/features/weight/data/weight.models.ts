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
