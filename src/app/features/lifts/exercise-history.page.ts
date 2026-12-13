import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonToolbar } from '@ionic/angular';
import { backLink } from '@core/layout/back-link';
import { QuestStore } from '@core/quest/quest.store';
import { LineChart } from '@shared/ui/line-chart';
import { PageTitle } from '@shared/ui/page-title';
import { SegmentedSwitch } from '@shared/ui/segmented-switch';
import {
  HISTORY_RANGES,
  parseHistoryRange,
  toExerciseHistoryVm,
} from './data/exercise-history.mappers';
import type { HistoryRange } from './data/lifts.models';

/** One exercise: its estimated 1-rep max over time, personal bests and recent sessions. */
@Component({
  selector: 'app-exercise-history-page',
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonContent,
    RouterLink,
    PageTitle,
    SegmentedSwitch,
    LineChart,
  ],
  templateUrl: './exercise-history.page.html',
  styleUrl: './exercise-history.page.scss',
})
export class ExerciseHistoryPage {
  private readonly store = inject(QuestStore);

  protected readonly back = backLink();

  readonly id = input.required<string>();

  protected readonly ranges = HISTORY_RANGES;
  protected readonly $range = signal<HistoryRange>('8w');
  protected readonly $vm = computed(() =>
    toExerciseHistoryVm(this.store.$data(), this.id(), this.$range(), this.store.$today()),
  );

  protected chooseRange(id: string): void {
    const range = parseHistoryRange(id);
    if (range) {
      this.$range.set(range);
    }
  }
}
