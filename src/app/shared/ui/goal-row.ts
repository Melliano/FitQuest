import { Component, input } from '@angular/core';
import { IonIcon } from '@ionic/angular';
import { ProgressBar } from './progress-bar';
import { Tick } from './tick';
import type { GoalRowVm } from './goal-row.models';

/** A mission on Today or a goal on Goals: icon tile, title, detail, points, and a round tick that fills in when done. */
@Component({
  selector: 'app-goal-row',
  imports: [IonIcon, ProgressBar, Tick],
  templateUrl: './goal-row.html',
  styleUrl: './goal-row.scss',
})
export class GoalRow {
  readonly goal = input.required<GoalRowVm>();
}
