import { Component, input, output } from '@angular/core';
import { AddItem } from '@shared/ui/add-item';
import type { AddedItem } from '@shared/ui/add-item.models';
import type { SegmentOption } from '@shared/ui/segmented-switch.models';
import type { PickerRowVm } from '../data/lift-log.models';

/**
 * Adds one more exercise to a lift day, only from those for the day's muscles: the person's own
 * list, common ones they don't have yet, or a new one they name.
 */
@Component({
  selector: 'app-exercise-picker',
  imports: [AddItem],
  templateUrl: './exercise-picker.html',
  styleUrl: './exercise-picker.scss',
})
export class ExercisePicker {
  /** "Back & biceps". */
  readonly title = input.required<string>();
  readonly rows = input.required<readonly PickerRowVm[]>();
  readonly suggestions = input.required<readonly PickerRowVm[]>();
  readonly equipment = input.required<readonly SegmentOption[]>();

  /** The id of an exercise on the person's list. */
  readonly pick = output<string>();
  /** The id of a common exercise, to join the person's list. */
  readonly pickSuggestion = output<string>();
  /** A new exercise's name and equipment. */
  readonly create = output<AddedItem>();
}
