import { Component, input } from '@angular/core';
import type { WeekPlanDayVm } from './week-plan.models';

/** The Mon–Sun strip on Today: each day's planned session, done days tinted, today solid. */
@Component({
  selector: 'app-week-plan',
  templateUrl: './week-plan.html',
  styleUrl: './week-plan.scss',
})
export class WeekPlan {
  readonly days = input.required<readonly WeekPlanDayVm[]>();
}
