import { Component, input, output } from '@angular/core';
import { ProgressBar } from '@shared/ui/progress-bar';
import type { TreatRowVm } from './treat-row.models';

/** One treat: progress towards its cost, and a Redeem button once there are enough points. */
@Component({
  selector: 'app-treat-row',
  imports: [ProgressBar],
  templateUrl: './treat-row.html',
  styleUrl: './treat-row.scss',
})
export class TreatRow {
  readonly treat = input.required<TreatRowVm>();

  readonly redeem = output<string>();
}
