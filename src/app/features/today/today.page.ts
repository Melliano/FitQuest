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
import { canLogOn } from '@core/quest/backfill';
import { swapSessions } from '@core/quest/plan';
import { isUntickable } from '@core/quest/untick';
import { QuestStore } from '@core/quest/quest.store';
import type { IsoDate } from '@shared/models/iso-date.models';
import { Confetti } from '@shared/ui/confetti';
import { GoalRow } from '@shared/ui/goal-row';
import { Notice } from '@shared/ui/notice';
import { PageTitle } from '@shared/ui/page-title';
import { PillButton } from '@shared/ui/pill-button';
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
import { MissionDays } from './ui/mission-days';
import { WeekPlan } from './ui/week-plan';
import type { PlanSwap } from './ui/week-plan.models';

/**
 * Today: the day's missions, how the week and month are going, and the next treat. A day in the
 * week before can be picked to tick what was missed; it then shows only that day's missions.
 */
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
    MissionDays,
    Notice,
    PillButton,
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

  /** An earlier day picked to catch up, or undefined for today (so it follows the date). */
  private readonly $shownState = signal<IsoDate | undefined>(undefined);
  /** The day shown. Back to today once the day picked is too long ago to change. */
  private readonly $day = computed(() => {
    const shown = this.$shownState();
    const today = this.store.$today();
    return shown !== undefined && canLogOn(shown, today) ? shown : today;
  });
  private readonly $base = computed(() =>
    toTodayVm(this.store.$data(), this.store.$summary(), this.store.$today(), this.$day()),
  );

  /**
   * What's been won since Today last showed. Today stays alive under a pushed screen, so after
   * logging a mission and coming back this holds the mission just done.
   */
  private readonly $celebration = linkedSignal<
    ReturnType<typeof toTodayProgress>,
    TodayCelebration
  >({
    source: () => toTodayProgress(this.$base(), this.store.$summary().level, this.$day()),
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

  /** Shows an earlier day's missions to tick what was missed, or today's again. */
  protected showDay(day: IsoDate): void {
    this.$shownState.set(day === this.store.$today() ? undefined : day);
  }

  protected showToday(): void {
    this.$shownState.set(undefined);
  }

  /** Marks the day shown as rested, or takes the mark off if it was tapped by mistake. */
  protected toggleRest(): void {
    const day = this.$day();
    const wasRested = this.store.$data().restDays.includes(day);
    this.store.toggleRest(day);
    this.feedback.give(wasRested ? 'untick' : 'tick');
  }

  /** Takes back what was logged for a mission, with Undo for a slip of the finger. */
  protected async untick(missionId: string, title: string): Promise<void> {
    if (!isUntickable(missionId)) {
      return;
    }
    const removed = this.store.untickMission(missionId, this.$day());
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
