import { Component, input, output } from '@angular/core';
import type { IsoDate } from '@shared/models/iso-date.models';
import type { DayPickerDayVm } from './day-picker.models';

/**
 * A row of recent days to log for, today last. Days with nothing logged get an orange edge so a
 * missed day stands out.
 *
 *   <app-day-picker label="Day" [days]="vm.days" [selected]="vm.day" (pick)="pickDay($event)" />
 */
@Component({
  selector: 'app-day-picker',
  templateUrl: './day-picker.html',
  styleUrl: './day-picker.scss',
})
export class DayPicker {
  /** What the row picks, for screen readers. */
  readonly label = input.required<string>();
  readonly days = input.required<readonly DayPickerDayVm[]>();
  readonly selected = input.required<IsoDate>();

  readonly pick = output<IsoDate>();
}
