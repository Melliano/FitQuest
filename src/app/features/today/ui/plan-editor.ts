import { Component, input, output } from '@angular/core';
import {
  IonItem,
  IonLabel,
  IonList,
  IonReorder,
  IonReorderGroup,
  type ReorderEndCustomEvent,
} from '@ionic/angular';
import type { PlanEditorDayVm, PlanMove } from './plan-editor.models';

/** The week's days in order; drag a session by its handle to move it to another day. */
@Component({
  selector: 'app-plan-editor',
  imports: [IonList, IonReorderGroup, IonItem, IonLabel, IonReorder],
  templateUrl: './plan-editor.html',
  styleUrl: './plan-editor.scss',
})
export class PlanEditor {
  readonly days = input.required<readonly PlanEditorDayVm[]>();

  readonly moved = output<PlanMove>();

  protected reorder(event: ReorderEndCustomEvent): void {
    const { from, to } = event.detail;
    // Put the rows back: the days stay where they are and the new plan re-renders the sessions.
    event.detail.complete(false);
    const days = this.days();
    const fromDay = days[from];
    const toDay = days[to];
    if (fromDay && toDay && from !== to) {
      this.moved.emit({ from: fromDay.weekday, to: toDay.weekday });
    }
  }
}
