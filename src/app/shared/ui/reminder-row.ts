import { Component, input, output } from '@angular/core';
import { IonToggle } from '@ionic/angular';

/**
 * One reminder: its name, when it applies, its time and an on/off switch. The time can be changed
 * while it's off; the container passes the new values back in.
 *
 *   <app-reminder-row label="Calories" detail="End of the day" [on]="true" time="21:30"
 *     (switched)="turn($event)" (timeChange)="setTime($event)" />
 */
@Component({
  selector: 'app-reminder-row',
  imports: [IonToggle],
  templateUrl: './reminder-row.html',
  styleUrl: './reminder-row.scss',
})
export class ReminderRow {
  readonly label = input.required<string>();
  readonly detail = input.required<string>();
  readonly on = input.required<boolean>();
  /** `hh:mm`, as a time input reads and writes it. */
  readonly time = input.required<string>();

  readonly switched = output<boolean>();
  readonly timeChange = output<string>();

  protected changeTime(event: Event): void {
    if (event.target instanceof HTMLInputElement && event.target.value !== '') {
      this.timeChange.emit(event.target.value);
    }
  }

  protected toggle(event: CustomEvent<{ checked: boolean }>): void {
    this.switched.emit(event.detail.checked);
  }
}
