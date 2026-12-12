import { Component, input, output } from '@angular/core';
import { IonIcon } from '@ionic/angular';
import type { ActivityOptionVm } from './activity-picker.models';

/** The grid of things to log at the top of Log. Emits the chosen id; the container keeps it. */
@Component({
  selector: 'app-activity-picker',
  imports: [IonIcon],
  templateUrl: './activity-picker.html',
  styleUrl: './activity-picker.scss',
})
export class ActivityPicker {
  readonly options = input.required<readonly ActivityOptionVm[]>();
  readonly value = input.required<string>();

  readonly valueChange = output<string>();
}
