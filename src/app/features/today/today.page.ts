import {
  Component,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonContent, IonHeader, IonIcon } from '@ionic/angular';
import { flameOutline } from 'ionicons/icons';
import { ToastService } from '@core/error/toast.service';
import { FeedbackService } from '@core/feedback/feedback.service';
import { ClockService } from '@core/platform/clock.service';
import { swapSessions } from '@core/quest/plan';
import { isUntickable } from '@core/quest/untick';
import { QuestStore } from '@core/quest/quest.store';
import { Confetti } from '@shared/ui/confetti';
import { GoalRow } from '@shared/ui/goal-row';
import { PageTitle } from '@shared/ui/page-title';
import { PointsCounter } from '@shared/ui/points-counter';
import { ProgressBar } from '@shared/ui/progress-bar';
import {
  celebrationBetween,
  NO_CELEBRATION,
  type TodayCelebration,
  toTodayProgress,
  withCelebration,
} from './data/celebration';
import { toSwapMessage, toTodayVm } from './data/today.mappers';
import { WeekPlan } from './ui/week-plan';
import type { PlanSwap } from './ui/week-plan.models';

/** Today: the day's missions, how the week and month are going, and the next treat. */
@Component({
  selector: 'app-today-page',
  imports: [
    IonHeader,
    IonContent,
    IonIcon,
    RouterLink,
    PageTitle,
    PointsCounter,
    GoalRow,
    ProgressBar,
    WeekPlan,
    Confetti,
  ],
  templateUrl: './today.page.html',
  styleUrl: './today.page.scss',
})
export class TodayPage {
  private readonly store = inject(QuestStore);
  private readonly clock = inject(ClockService);
  private readonly toasts = inject(ToastService);
  private readonly feedback = inject(FeedbackService);

  protected readonly icons = { streak: flameOutline } as const;
  private readonly $base = computed(() =>
    toTodayVm(this.store.$data(), this.store.$summary(), this.store.$today()),
  );

  /**
   * What's been won since Today last showed. Today stays alive under a pushed screen, so after
   * logging a mission and coming back this holds the mission just done.
   */
  private readonly $celebration = linkedSignal<
    ReturnType<typeof toTodayProgress>,
    TodayCelebration
  >({
    source: () => toTodayProgress(this.$base(), this.store.$summary().level, this.store.$today()),
    computation: (after, previous) => celebrationBetween(previous?.source, after),
  });

  protected readonly $vm = computed(() => withCelebration(this.$base(), this.$celebration()));
  /** Goes up by one for each big win, which fires the confetti. */
  protected readonly $wins = signal(0);

  /** Big wins get the chord and confetti; the mission's own chime played when it was saved. */
  protected readonly celebrate = effect((onCleanup) => {
    const celebration = this.$celebration();
    if (celebration === NO_CELEBRATION) {
      return;
    }
    const win = celebration.win;
    if (win !== undefined) {
      untracked(() => {
        this.$wins.update((n) => n + 1);
        this.feedback.give('celebrate');
        void this.toasts.show(win, 'success');
      });
    }
    // Once the rows have had their moment, settle them, so coming back later doesn't replay it.
    const settle = setTimeout(() => {
      this.$celebration.set(NO_CELEBRATION);
    }, 1500);
    onCleanup(() => {
      clearTimeout(settle);
    });
  });

  ionViewWillEnter(): void {
    this.clock.refresh();
  }

  /** Marks today's rest day as rested, or takes the mark off if it was tapped by mistake. */
  protected toggleRest(): void {
    const wasRested = this.store.$data().restDays.includes(this.store.$today());
    this.store.toggleRestToday();
    this.feedback.give(wasRested ? 'untick' : 'tick');
  }

  /** Takes back what was logged for a mission, with Undo for a slip of the finger. */
  protected async untick(missionId: string, title: string): Promise<void> {
    if (!isUntickable(missionId)) {
      return;
    }
    const removed = this.store.untickMission(missionId);
    if (!removed) {
      return;
    }
    this.feedback.give('untick');
    if ((await this.toasts.showUndo(`${title} unticked`)) === 'undo') {
      this.store.restoreUnticked(removed);
      this.feedback.give('tick');
    }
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
