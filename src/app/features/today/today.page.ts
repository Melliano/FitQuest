import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent, IonHeader, IonIcon } from '@ionic/angular';
import { flameOutline } from 'ionicons/icons';
import { ToastService } from '@core/error/toast.service';
import { ClockService } from '@core/platform/clock.service';
import { swapSessions } from '@core/quest/plan';
import { QuestStore } from '@core/quest/quest.store';
import { GoalRow } from '@shared/ui/goal-row';
import { PageTitle } from '@shared/ui/page-title';
import { ProgressBar } from '@shared/ui/progress-bar';
import { toSwapMessage, toTodayVm } from './data/today.mappers';
import { WeekPlan } from './ui/week-plan';
import type { PlanSwap } from './ui/week-plan.models';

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
  private readonly toasts = inject(ToastService);

  protected readonly icons = { streak: flameOutline } as const;
  protected readonly $vm = computed(() =>
    toTodayVm(this.store.$data(), this.store.$summary(), this.store.$today()),
  );

  ionViewWillEnter(): void {
    this.clock.refresh();
  }

  /** Marks today's rest day as rested, or takes the mark off if it was tapped by mistake. */
  protected toggleRest(): void {
    this.store.toggleRestToday();
  }

  /** Swaps two days from today on. Past days keep their plan and points; Undo puts it back. */
  protected async swapDays(swap: PlanSwap): Promise<void> {
    const before = this.store.$data().settings.plan;
    this.store.changePlan(swapSessions(before, swap.from, swap.to));
    if ((await this.toasts.showUndo(toSwapMessage(before, swap))) === 'undo') {
      this.store.changePlan(before);
    }
  }
}
