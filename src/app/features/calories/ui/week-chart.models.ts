export interface WeekChartBarVm {
  readonly date: string;
  readonly letter: string;
  /** 0–100 of the chart's height. */
  readonly percent: number;
  readonly state: 'within' | 'over' | 'today' | 'empty';
}

export interface WeekChartVm {
  readonly bars: readonly WeekChartBarVm[];
  /** Where the goal line sits, 0–100 of the chart's height. */
  readonly goalPercent: number;
  /** "4 of 5 days within". */
  readonly summary: string;
  /** Spoken description of every bar. */
  readonly label: string;
  /** "Within 1,750". */
  readonly withinLabel: string;
}
