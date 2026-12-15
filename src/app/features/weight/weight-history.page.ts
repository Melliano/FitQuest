import { Component, computed, inject, signal } from '@angular/core';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonToolbar } from '@ionic/angular';
import { backLink } from '@core/layout/back-link';
import { QuestStore } from '@core/quest/quest.store';
import { PageTitle } from '@shared/ui/page-title';
import { SegmentedSwitch } from '@shared/ui/segmented-switch';
import { HISTORY_VIEWS, parseHistoryView, toWeightPeriodsVm } from './data/weight-history.mappers';
import type { HistoryView } from './data/weight.models';

/** Weight history: averages and changes by week or by month, next to calories. */
@Component({
  selector: 'app-weight-history-page',
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonContent,
    PageTitle,
    SegmentedSwitch,
  ],
  templateUrl: './weight-history.page.html',
  styleUrl: './weight-history.page.scss',
})
export class WeightHistoryPage {
  private readonly store = inject(QuestStore);

  protected readonly back = backLink();

  protected readonly views = HISTORY_VIEWS;
  protected readonly $view = signal<HistoryView>('week');
  protected readonly $vm = computed(() =>
    toWeightPeriodsVm(this.store.$data(), this.store.$today(), this.$view()),
  );

  protected chooseView(id: string): void {
    const view = parseHistoryView(id);
    if (view) {
      this.$view.set(view);
    }
  }
}
