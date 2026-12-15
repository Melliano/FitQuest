import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonModal,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { chevronBack, chevronForward, trashOutline } from 'ionicons/icons';
import { ToastService } from '@core/error/toast.service';
import { backLink } from '@core/layout/back-link';
import { QuestStore } from '@core/quest/quest.store';
import type { IsoDate } from '@shared/models/iso-date.models';
import { LineChart } from '@shared/ui/line-chart';
import { PageTitle } from '@shared/ui/page-title';
import { SegmentedSwitch } from '@shared/ui/segmented-switch';
import { formatShortDate, startOfMonth } from '@shared/util/dates';
import { bodyWeightFromInput } from '@shared/util/units';
import { toWeightDaysVm } from './data/weight-days.mappers';
import { HISTORY_VIEWS, parseHistoryView, toWeightPeriodsVm } from './data/weight-history.mappers';
import type { HistoryView } from './data/weight.models';
import { WeightDayRow } from './ui/weight-day-row';
import type { DayRowVm } from './ui/weight-day-row.models';

/** Weight history: every weigh-in by day, or averages by week or month next to calories. */
@Component({
  selector: 'app-weight-history-page',
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonButton,
    IonIcon,
    IonInput,
    IonModal,
    IonTitle,
    ReactiveFormsModule,
    WeightDayRow,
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
  private readonly toasts = inject(ToastService);

  protected readonly back = backLink();
  protected readonly icons = { chevronBack, chevronForward, delete: trashOutline };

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

  /** The day being fixed in the sheet, if it's open. */
  protected readonly $fixing = signal<DayRowVm | undefined>(undefined);
  protected readonly $fixTitle = computed(() => {
    const day = this.$fixing();
    return day === undefined ? '' : formatShortDate(day.key);
  });
  protected readonly $fixLabel = computed(() => `Weight (${this.$fixing()?.unit ?? 'kg'})`);
  protected readonly weight = new FormControl<number | null>(null);

  protected openFix(day: DayRowVm): void {
    this.weight.setValue(day.input ?? null);
    this.$fixing.set(day);
  }

  protected closeFix(): void {
    this.$fixing.set(undefined);
  }

  protected async saveFix(): Promise<void> {
    const day = this.$fixing();
    const value = this.weight.value;
    if (day === undefined) {
      return;
    }
    if (value === null || !Number.isFinite(value) || value <= 0) {
      this.weight.markAsTouched();
      return;
    }
    const kg = bodyWeightFromInput(value, this.store.$data().settings.units.bodyWeight);
    this.store.log({ kind: 'weigh-in', kg }, day.key);
    this.$fixing.set(undefined);
    await this.toasts.show(`Weigh-in for ${formatShortDate(day.key)} saved`, 'success');
  }

  protected async deleteFix(): Promise<void> {
    const day = this.$fixing();
    if (day === undefined) {
      return;
    }
    const removed = this.store.untickMission('weigh-in', day.key);
    this.$fixing.set(undefined);
    if (removed === undefined) {
      return;
    }
    const choice = await this.toasts.showUndo(`Weigh-in for ${formatShortDate(day.key)} deleted`);
    if (choice === 'undo') {
      this.store.restoreUnticked(removed);
    }
  }
}
