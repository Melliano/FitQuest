import { Component, computed, input } from '@angular/core';

/**
 * A round tick: an empty ring while something is to do, filled with a check that draws itself in
 * once it's done. `celebrate` pops it, for the moment it was just ticked (not when a screen
 * opens with it already done). Unticking undraws the check. `inProgress` rings it in green for
 * something started and not finished; `missed` crosses it out in orange.
 *
 *   <app-tick [done]="row.isDone" [celebrate]="row.isJustDone" />
 */
@Component({
  selector: 'app-tick',
  templateUrl: './tick.html',
  styleUrl: './tick.scss',
  host: {
    role: 'img',
    '[attr.aria-label]': '$label()',
    '[class.done]': 'done()',
    '[class.in-progress]': '!done() && inProgress()',
    '[class.missed]': '!done() && missed()',
    '[class.celebrate]': 'done() && celebrate()',
  },
})
export class Tick {
  readonly done = input(false);
  readonly celebrate = input(false);
  readonly inProgress = input(false);
  /** Can't be done any more: an orange cross in place of the check. */
  readonly missed = input(false);

  protected readonly $label = computed(() => {
    if (this.done()) {
      return 'Done';
    }
    if (this.missed()) {
      return 'Missed';
    }
    return this.inProgress() ? 'In progress' : 'Not done';
  });
}
