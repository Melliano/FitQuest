import { Component, input, output } from '@angular/core';
import { SegmentedSwitch } from '@shared/ui/segmented-switch';
import type { SegmentOption } from '@shared/ui/segmented-switch.models';
import type { PickerRowVm } from '../data/lift-log.models';

/** The person's exercise list, filtered by plan day, to add one more to a lift day. */
@Component({
  selector: 'app-exercise-picker',
  imports: [SegmentedSwitch],
  templateUrl: './exercise-picker.html',
  styleUrl: './exercise-picker.scss',
})
export class ExercisePicker {
  readonly filters = input.required<readonly SegmentOption[]>();
  readonly filter = input.required<string>();
  readonly rows = input.required<readonly PickerRowVm[]>();

  readonly filterChange = output<string>();
  /** The id of the exercise chosen. */
  readonly pick = output<string>();
}
