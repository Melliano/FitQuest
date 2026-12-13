import { Component, input, output } from '@angular/core';
import type { CheckItem } from './check-list.models';

/**
 * A titled card of items to tick, such as the exercises for one lift day. Ticking emits the item's
 * id; the container passes the new state back in.
 *
 *   <app-check-list title="Chest & triceps" note="Mon" [items]="items" (toggled)="flip($event)" />
 */
@Component({
  selector: 'app-check-list',
  templateUrl: './check-list.html',
  styleUrl: './check-list.scss',
})
export class CheckList {
  readonly title = input.required<string>();
  /** A short note beside the title, such as "Mon · 3 picked". */
  readonly note = input('');
  readonly items = input.required<readonly CheckItem[]>();

  readonly toggled = output<string>();
}
