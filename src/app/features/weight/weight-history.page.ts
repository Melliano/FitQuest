import { Component, computed, inject, signal } from '@angular/core';
import {
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonToolbar,
} from '@ionic/angular';
import { chevronBack, chevronForward } from 'ionicons/icons';
import { backLink } from '@core/layout/back-link';
import { QuestStore } from '@core/quest/quest.store';
import type { IsoDate } from '@shared/models/iso-date.models';
import { LineChart } from '@shared/ui/line-chart';
import { PageTitle } from '@shared/ui/page-title';
import { SegmentedSwitch } from '@shared/ui/segmented-switch';
import { startOfMonth } from '@shared/util/dates';
import { toWeightDaysVm } from './data/weight-days.mappers';
import { HISTORY_VIEWS, parseHistoryView, toWeightPeriodsVm } from './data/weight-history.mappers';
import type { HistoryView } from './data/weight.models';

/** Weight history: every weigh-in by day, or averages by week or month next to calories. */
@Component({
  selector: 'app-weight-history-page',
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonIcon,
    IonContent,
    PageTitle,
    SegmentedSwitch,
    LineChart,
  ],
  templateUrl: './weight-history.page.html',
  styleUrl: './weight-history.page.scss',
})
export class WeightHistoryPage {
  private readonly store = inject(QuestStore);

  protected readonly back = backLink();
  protected readonly icons = { chevronBack, chevronForward };

  protected readonly views = HISTORY_VIEWS;
  protected readonly $view = signal<HistoryView>('day');
  private readonly $month = signal<IsoDate>(startOfMonth(this.store.$today()));

  protected readonly $daysVm = computed(() =>
    this.$view() === 'day'
      ? toWeightDaysVm(this.store.$data(), this.store.$today(), this.$month())
      : undefined,
  );
  protected readonly $periodsVm = computed(() => {
    const view = this.$view();
    return view === 'day'
      ? undefined
      : toWeightPeriodsVm(this.store.$data(), this.store.$today(), view);
  });

  protected chooseView(id: string): void {
    const view = parseHistoryView(id);
    if (view) {
      this.$view.set(view);
    }
  }

  /** Shows the days of `month`, from a week or month row or the month arrows. */
  protected showMonth(month: IsoDate | undefined): void {
    if (month !== undefined) {
      this.$month.set(month);
      this.$view.set('day');
    }
  }
}
