import { booleanAttribute, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonIcon } from '@ionic/angular';
import { personCircleOutline } from 'ionicons/icons';

/**
 * The big title at the top of a screen, with an optional small line above it (the date) and an
 * end slot for things like the points total. The five tab screens set `account` to show the user
 * icon, top right, that opens Settings:
 *
 *   <app-page-title title="Goals" eyebrow="Sat 12 Dec" account><div page-title-end>…</div></app-page-title>
 */
@Component({
  selector: 'app-page-title',
  imports: [RouterLink, IonIcon],
  templateUrl: './page-title.html',
  styleUrl: './page-title.scss',
  // A block, not a custom element's default inline box: Ionic slides a header's non-toolbar
  // children with their screen, and a transform does nothing on an inline box, so the old title
  // stayed on top of the next screen during transitions.
  host: { style: 'display: block' },
})
export class PageTitle {
  readonly title = input.required<string>();
  readonly eyebrow = input<string>();
  /** Show the user icon that opens Settings. */
  readonly account = input(false, { transform: booleanAttribute });

  protected readonly icons = { account: personCircleOutline } as const;
}
