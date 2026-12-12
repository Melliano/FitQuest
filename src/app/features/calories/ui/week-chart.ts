import { Component, input } from '@angular/core';
import type { WeekChartVm } from './week-chart.models';

/** This week's daily totals as bars, with the goal as a dashed line. */
@Component({
  selector: 'app-week-chart',
  templateUrl: './week-chart.html',
  styleUrl: './week-chart.scss',
})
export class WeekChart {
  readonly chart = input.required<WeekChartVm>();
}
