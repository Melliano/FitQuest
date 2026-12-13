import { Component, input } from '@angular/core';

/**
 * A soft green box with a bold line and a sentence under it, for context about what's being
 * logged, such as "Logging for Tue 15 Dec".
 *
 *   <app-notice title="Logging for Tue 15 Dec" detail="It counts for Tue 15 Dec…" />
 */
@Component({
  selector: 'app-notice',
  templateUrl: './notice.html',
  styleUrl: './notice.scss',
  host: { role: 'status' },
})
export class Notice {
  readonly title = input.required<string>();
  readonly detail = input('');
}
