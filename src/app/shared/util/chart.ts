import type { LineChartVm } from '@shared/ui/line-chart.models';

/** The viewBox the line chart draws in (see line-chart.html). */
export const CHART_WIDTH = 300;
export const CHART_HEIGHT = 110;
/** Room round the line so the end dots aren't clipped. */
const INSET = 8;
/** Space above and below the line, as a share of its range. */
const HEADROOM = 0.15;
const HALF = 2;
/** Positions are rounded to a tenth of a viewBox unit. */
const TENTHS = 10;

export interface ChartValue {
  /** Already formatted, such as "7 Dec". */
  readonly label: string;
  readonly value: number;
}

/**
 * Places values evenly along the x axis and scales them to fill the height, with three y labels.
 * A goal, if given, is drawn as a dashed line and kept in range.
 * Undefined with fewer than two values: one point isn't a trend.
 */
export function toLineChart(
  values: readonly ChartValue[],
  format: (value: number) => string,
  label: string,
  goal?: ChartValue,
): LineChartVm | undefined {
  const first = values.at(0);
  const last = values.at(-1);
  if (first === undefined || last === undefined || values.length < HALF) {
    return undefined;
  }
  const numbers = [...values.map((v) => v.value), ...(goal ? [goal.value] : [])];
  const spread = Math.max(...numbers) - Math.min(...numbers) || 1;
  const top = Math.max(...numbers) + spread * HEADROOM;
  const bottom = Math.min(...numbers) - spread * HEADROOM;
  const step = (CHART_WIDTH - INSET * HALF) / (values.length - 1);
  const tenth = (value: number): number => Math.round(value * TENTHS) / TENTHS;
  const height = CHART_HEIGHT - INSET * HALF;
  const yOf = (value: number): number => tenth(INSET + ((top - value) / (top - bottom)) * height);
  const dots = values.map((v, i) => ({
    x: tenth(INSET + i * step),
    y: yOf(v.value),
    isLast: i === values.length - 1,
  }));
  return {
    label,
    line: dots.map((d) => `${d.x},${d.y}`).join(' '),
    dots,
    yLabels: [format(top), format((top + bottom) / HALF), format(bottom)],
    xLabels: [first.label, last.label],
    goal: goal && { y: yOf(goal.value), label: goal.label },
  };
}
