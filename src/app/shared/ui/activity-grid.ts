import { Component, input, output } from '@angular/core';
import { IonIcon } from '@ionic/angular';
import type { ActivityGroupVm } from './activity-sheet.models';

/**
 * Activities in groups under headings, each a button with what it earns. Tapping one picks it.
 *
 *   <app-activity-grid [groups]="groups" (pick)="add($event)" />
 */
@Component({
  selector: 'app-activity-grid',
  imports: [IonIcon],
  templateUrl: './activity-grid.html',
  styleUrl: './activity-grid.scss',
})
export class ActivityGrid {
  readonly groups = input.required<readonly ActivityGroupVm[]>();

  /** The id of the activity picked. */
  readonly pick = output<string>();
}
