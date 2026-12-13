import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonToolbar } from '@ionic/angular';
import { backLink } from '@core/layout/back-link';
import type { GoalPeriod } from '@core/models/points.models';
import { ClockService } from '@core/platform/clock.service';
import { QuestStore } from '@core/quest/quest.store';
import { GoalRow } from '@shared/ui/goal-row';
import { PageTitle } from '@shared/ui/page-title';
import { SegmentedSwitch } from '@shared/ui/segmented-switch';
import type { SegmentOption } from '@shared/ui/segmented-switch.models';
import { parseGoalPeriod, toGoalsVm } from './data/goals.mappers';

const PERIODS: readonly (SegmentOption & { readonly id: GoalPeriod })[] = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'milestone', label: 'Milestones' },
];

/** Goals: every daily, weekly, monthly and one-off goal, with progress and points. */
@Component({
  selector: 'app-goals-page',
  imports: [
    IonBackButton,
    IonButtons,
    IonToolbar,
    IonHeader,
    IonContent,
    RouterLink,
    PageTitle,
    GoalRow,
    SegmentedSwitch,
  ],
  templateUrl: './goals.page.html',
  styleUrl: './goals.page.scss',
})
export class GoalsPage {
  private readonly store = inject(QuestStore);
  private readonly clock = inject(ClockService);

  /** Set when opened from Today; undefined at the top of the tab. */
  protected readonly back = backLink();

  /** `?period=` from Today's period cards. */
  readonly period = input<string>();

  protected readonly periods = PERIODS;
  protected readonly $period = linkedSignal(() => parseGoalPeriod(this.period()));
  protected readonly $vm = computed(() =>
    toGoalsVm(this.store.$data(), this.$period(), this.store.$today()),
  );

  ionViewWillEnter(): void {
    this.clock.refresh();
  }

  protected choose(id: string): void {
    this.$period.set(parseGoalPeriod(id));
  }
}
