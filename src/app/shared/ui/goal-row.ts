import { Component, input } from '@angular/core';
import { IonIcon } from '@ionic/angular';
import { checkmarkOutline } from 'ionicons/icons';
import { ProgressBar } from './progress-bar';
import type { GoalRowVm } from './goal-row.models';

/** A mission on Today or a goal on Goals: icon tile, title, detail, points, and a tick when done. */
@Component({
  selector: 'app-goal-row',
  imports: [IonIcon, ProgressBar],
  templateUrl: './goal-row.html',
  styleUrl: './goal-row.scss',
})
export class GoalRow {
  readonly goal = input.required<GoalRowVm>();

  protected readonly icons = { done: checkmarkOutline } as const;
}
