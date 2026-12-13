import { Component, input, output } from '@angular/core';
import type { ValueRow } from './value-list.models';

/**
 * Rows to tap, each showing a name and its value, such as "Mon · Chest & triceps". Tapping one
 * emits its id; the container decides what changes.
 *
 *   <app-value-list ariaLabel="Week plan" [rows]="$days()" (pressed)="next($event)" />
 */
@Component({
  selector: 'app-value-list',
  templateUrl: './value-list.html',
  styleUrl: './value-list.scss',
})
export class ValueList {
  readonly rows = input.required<readonly ValueRow[]>();
  readonly ariaLabel = input.required<string>();

  readonly pressed = output<string>();
}
