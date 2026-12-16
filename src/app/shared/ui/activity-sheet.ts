import { Component, input, output } from '@angular/core';
import { IonButton, IonButtons, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';
import { ActivityGrid } from './activity-grid';
import type { ActivityGroupVm } from './activity-sheet.models';

/**
 * A sheet listing activities in groups to pick one: to add a session to a day, or do something
 * else instead of a planned one. Content for an `ion-modal`.
 *
 *   <app-activity-sheet title="Add a session" [note]="…" [groups]="groups" (pick)="…"
 *                       (dismiss)="…" />
 */
@Component({
  selector: 'app-activity-sheet',
  // Ionic lays out a modal's header and content only inside an .ion-page element.
  host: { class: 'ion-page' },
  imports: [IonHeader, IonToolbar, IonButtons, IonButton, IonTitle, IonContent, ActivityGrid],
  templateUrl: './activity-sheet.html',
  styleUrl: './activity-sheet.scss',
})
export class ActivitySheet {
  readonly title = input.required<string>();
  /** A line under the title: "For today, Thu 17 Dec". */
  readonly note = input<string>();
  readonly groups = input.required<readonly ActivityGroupVm[]>();

  /** The id of the activity picked. */
  readonly pick = output<string>();
  readonly dismiss = output();
}
