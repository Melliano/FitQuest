import { Component, input, output } from '@angular/core';
import { IonIcon } from '@ionic/angular';
import type { WhatsNewItemVm } from './whats-new-list.models';

/**
 * "What's new" notes as cards: an icon tile, a title, a sentence, and "Show me" for a note about
 * one screen.
 *
 *   <app-whats-new-list [notes]="notes" (show)="open($event)" />
 */
@Component({
  selector: 'app-whats-new-list',
  imports: [IonIcon],
  templateUrl: './whats-new-list.html',
  styleUrl: './whats-new-list.scss',
})
export class WhatsNewList {
  readonly notes = input.required<readonly WhatsNewItemVm[]>();

  /** The link of the note whose "Show me" was tapped. */
  readonly show = output<string>();
}
