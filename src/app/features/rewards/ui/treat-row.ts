import { Component, input, output } from '@angular/core';
import { IonIcon } from '@ionic/angular';
import { createOutline } from 'ionicons/icons';
import { ProgressBar } from '@shared/ui/progress-bar';
import type { TreatRowVm } from './treat-row.models';

/**
 * One treat: progress towards its cost, and a Redeem button once there are enough points. Tapping
 * the treat itself asks to edit it.
 */
@Component({
  selector: 'app-treat-row',
  imports: [IonIcon, ProgressBar],
  templateUrl: './treat-row.html',
  styleUrl: './treat-row.scss',
})
export class TreatRow {
  readonly treat = input.required<TreatRowVm>();

  readonly redeem = output<string>();
  readonly edit = output<string>();

  protected readonly icons = { edit: createOutline } as const;
}
