/** A point already placed in the chart's viewBox. */
export interface ChartDot {
  readonly x: number;
  readonly y: number;
  readonly isLast: boolean;
}

/** A simple line chart, worked out by `toLineChart` (shared/util/chart.ts). */
export interface LineChartVm {
  /** Read out instead of the picture, such as "Estimated 1-rep max over 8 weeks". */
  readonly label: string;
  /** The SVG polyline's `points`. */
  readonly line: string;
  readonly dots: readonly ChartDot[];
  /** Top, middle and bottom values, already formatted. */
  readonly yLabels: readonly string[];
  /** The first and last dates, already formatted. */
  readonly xLabels: readonly [string, string];
  /** A dashed level line, such as the goal weight, with its legend ("Goal 80 kg"). */
  readonly goal: { readonly y: number; readonly label: string } | undefined;
}
