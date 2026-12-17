import { Component, input, output } from '@angular/core';
import type { IsoDate } from '@shared/models/iso-date.models';
import type { MissionDayVm } from './mission-days.models';

/**
 * Today and the week before it, today last, each with a ring that fills as its missions are done, whatever
 * their number. A day gone by with
 * something still to log has an orange edge. Tapping a day shows its missions.
 *
 *   <app-mission-days [days]="vm.days" [selected]="vm.day" (pick)="showDay($event)" />
 */
@Component({
  selector: 'app-mission-days',
  templateUrl: './mission-days.html',
  styleUrl: './mission-days.scss',
})
export class MissionDays {
  readonly days = input.required<readonly MissionDayVm[]>();
  readonly selected = input.required<IsoDate>();

  readonly pick = output<IsoDate>();
}
