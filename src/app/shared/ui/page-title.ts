import { Component, input } from '@angular/core';

/**
 * The big title at the top of a screen, with an optional small line above it (the date) and an
 * end slot for things like the points total:
 *
 *   <app-page-title title="Goals" eyebrow="Sat 12 Dec"><div page-title-end>…</div></app-page-title>
 */
@Component({
  selector: 'app-page-title',
  templateUrl: './page-title.html',
  styleUrl: './page-title.scss',
})
export class PageTitle {
  readonly title = input.required<string>();
  readonly eyebrow = input<string>();
}
