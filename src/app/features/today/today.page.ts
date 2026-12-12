import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent, IonHeader, IonIcon } from '@ionic/angular';
import { flameOutline } from 'ionicons/icons';
import { ClockService } from '@core/platform/clock.service';
import { QuestStore } from '@core/quest/quest.store';
import { GoalRow } from '@shared/ui/goal-row';
import { PageTitle } from '@shared/ui/page-title';
import { ProgressBar } from '@shared/ui/progress-bar';
import { toTodayVm } from './data/today.mappers';
import { WeekPlan } from './ui/week-plan';

/** Today: the day's missions, how the week and month are going, and the next treat. */
@Component({
  selector: 'app-today-page',
  imports: [IonHeader, IonContent, IonIcon, RouterLink, PageTitle, GoalRow, ProgressBar, WeekPlan],
  templateUrl: './today.page.html',
  styleUrl: './today.page.scss',
})
export class TodayPage {
  private readonly store = inject(QuestStore);
  private readonly clock = inject(ClockService);

  protected readonly icons = { streak: flameOutline } as const;
  protected readonly $vm = computed(() =>
    toTodayVm(this.store.$data(), this.store.$summary(), this.store.$today()),
  );

  ionViewWillEnter(): void {
    this.clock.refresh();
  }
}
