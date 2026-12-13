import { Component, input } from '@angular/core';
import { CHART_HEIGHT, CHART_WIDTH } from '@shared/util/chart';
import type { LineChartVm } from './line-chart.models';

/** A line over time with its last point marked, such as an exercise's estimated 1-rep max. */
@Component({
  selector: 'app-line-chart',
  templateUrl: './line-chart.html',
  styleUrl: './line-chart.scss',
})
export class LineChart {
  readonly chart = input.required<LineChartVm>();

  protected readonly viewBox = `0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`;
  protected readonly width = CHART_WIDTH;
}
