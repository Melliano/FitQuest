import { Component, input, output } from '@angular/core';
import { IonButton, IonContent, IonFooter, IonIcon, IonToolbar } from '@ionic/angular';
import { sparklesOutline } from 'ionicons/icons';
import { WhatsNewList } from './whats-new-list';
import type { WhatsNewItemVm } from './whats-new-list.models';

/**
 * The sheet that opens the first time FitQuest starts on a new version: what changed since this
 * phone last looked. Content for an `ion-modal`.
 *
 *   <app-whats-new-sheet [notes]="notes" [more]="2" (show)="open($event)" (seeAll)="…"
 *                        (done)="close()" />
 */
@Component({
  selector: 'app-whats-new-sheet',
  // Ionic lays out a modal's content and footer only inside an .ion-page element.
  host: { class: 'ion-page' },
  imports: [IonContent, IonFooter, IonToolbar, IonButton, IonIcon, WhatsNewList],
  templateUrl: './whats-new-sheet.html',
  styleUrl: './whats-new-sheet.scss',
})
export class WhatsNewSheet {
  readonly notes = input.required<readonly WhatsNewItemVm[]>();
  /** How many more notes there are than the sheet lists. */
  readonly more = input(0);

  /** The link of the note whose "Show me" was tapped. */
  readonly show = output<string>();
  /** "See all", when there are more notes than the sheet lists. */
  readonly seeAll = output();
  /** "Got it". */
  readonly done = output();

  protected readonly sparkles = sparklesOutline;
}
