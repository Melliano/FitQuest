import { Component, computed, inject, input } from '@angular/core';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonToolbar } from '@ionic/angular';
import { backLink } from '@core/layout/back-link';
import { pointsOnDay } from '@core/quest/breakdown';
import { QuestStore } from '@core/quest/quest.store';
import { GoalRow } from '@shared/ui/goal-row';
import { Ledger } from '@shared/ui/ledger';
import { PageTitle } from '@shared/ui/page-title';
import { parseIsoDate } from '@shared/util/dates';
import { toPointsDayVm } from './data/points.mappers';

/** One day's points, mission by mission, from Your points. */
@Component({
  selector: 'app-points-day-page',
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonContent,
    PageTitle,
    GoalRow,
    Ledger,
  ],
  templateUrl: './points-day.page.html',
  styleUrl: './points-day.page.scss',
})
export class PointsDayPage {
  private readonly store = inject(QuestStore);

  /** `:day` from the link: "2026-12-15". */
  readonly day = input<string>();

  protected readonly back = backLink();

  protected readonly $vm = computed(() => {
    const today = this.store.$today();
    const day = parseIsoDate(this.day() ?? '');
    return day === undefined || day > today
      ? undefined
      : toPointsDayVm(pointsOnDay(this.store.$data(), day, today), today);
  });
}
