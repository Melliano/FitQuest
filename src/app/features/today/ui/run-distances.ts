import { Component, input, output } from '@angular/core';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { add, checkmark, chevronBack, chevronForward, remove } from 'ionicons/icons';
import { ProgressBar } from '@shared/ui/progress-bar';
import type { RunDistanceChange, RunWeekVm } from './run-distances.models';

/** − or + on one run: which run, and which way. */
export interface RunDistanceStep {
  readonly index: number;
  readonly direction: 1 | -1;
}

/**
 * The Run distances sheet on Today: a week at a time, each run's distance to step with − and +
 * or type over, and the week's total against the weekly run goal.
 *
 *   <app-run-distances [week]="week" (step)="…" (distance)="…" (previous)="…" (next)="…"
 *                      (save)="…" (dismiss)="…" />
 */
@Component({
  selector: 'app-run-distances',
  // Ionic lays out a modal's header and content only inside an .ion-page element.
  host: { class: 'ion-page' },
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonButton,
    IonTitle,
    IonContent,
    IonIcon,
    ProgressBar,
  ],
  templateUrl: './run-distances.html',
  styleUrl: './run-distances.scss',
})
export class RunDistances {
  readonly week = input.required<RunWeekVm>();

  readonly step = output<RunDistanceStep>();
  readonly distance = output<RunDistanceChange>();
  readonly previous = output();
  readonly next = output();
  readonly save = output();
  readonly dismiss = output();

  protected readonly icons = {
    back: chevronBack,
    forward: chevronForward,
    shorter: remove,
    longer: add,
    done: checkmark,
  } as const;

  /** A typed distance, once the field is left. An empty field means "Any". */
  protected typed(index: number, event: Event): void {
    const target = event.target;
    if (target instanceof HTMLInputElement) {
      this.distance.emit({ index, value: target.value === '' ? 0 : Number(target.value) });
    }
  }
}
