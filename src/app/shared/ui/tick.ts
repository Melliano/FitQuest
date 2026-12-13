import { Component, input } from '@angular/core';

/**
 * A round tick: an empty ring while something is to do, filled with a check that draws itself in
 * once it's done. `celebrate` pops it, for the moment it was just ticked (not when a screen
 * opens with it already done). Unticking undraws the check.
 *
 *   <app-tick [done]="row.isDone" [celebrate]="row.isJustDone" />
 */
@Component({
  selector: 'app-tick',
  templateUrl: './tick.html',
  styleUrl: './tick.scss',
  host: {
    role: 'img',
    '[attr.aria-label]': 'done() ? "Done" : "Not done"',
    '[class.done]': 'done()',
    '[class.celebrate]': 'done() && celebrate()',
  },
})
export class Tick {
  readonly done = input(false);
  readonly celebrate = input(false);
}
