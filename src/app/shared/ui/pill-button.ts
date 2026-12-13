import { Component, input, output } from '@angular/core';

/**
 * A small rounded button for a nudge in a heading row, such as "3 days not logged". Orange for
 * calories, green for training.
 *
 *   <app-pill-button label="3 days not logged" tone="food" (pressed)="…" />
 */
@Component({
  selector: 'app-pill-button',
  templateUrl: './pill-button.html',
  styleUrl: './pill-button.scss',
})
export class PillButton {
  readonly label = input.required<string>();
  readonly tone = input<'food' | 'quest'>('quest');

  readonly pressed = output();
}
