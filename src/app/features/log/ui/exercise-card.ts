import { Component, input, output } from '@angular/core';
import type { ExerciseCardVm, SetChange } from '../data/lift-log.models';

/**
 * One exercise on a lift day: the last session, the next-weight hint and a row per set to fill
 * in and tick. It keeps no state: every change goes out and the container passes the card back.
 */
@Component({
  selector: 'app-exercise-card',
  templateUrl: './exercise-card.html',
  styleUrl: './exercise-card.scss',
})
export class ExerciseCard {
  readonly card = input.required<ExerciseCardVm>();

  readonly setChange = output<SetChange>();
  /** The index of the set ticked or unticked. */
  readonly tick = output<number>();
  readonly addSet = output();
  readonly remove = output();

  protected changeField(index: number, field: SetChange['field'], event: Event): void {
    const { target } = event;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }
    const value = target.value === '' ? null : Number(target.value);
    this.setChange.emit({ index, field, value: Number.isFinite(value) ? value : null });
  }
}
