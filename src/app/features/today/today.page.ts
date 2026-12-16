import {
  Component,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  untracked,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IonContent, IonHeader, IonIcon, IonModal } from '@ionic/angular';
import { addOutline, flameOutline, swapHorizontalOutline } from 'ionicons/icons';
import { ToastService } from '@core/error/toast.service';
import { FeedbackService } from '@core/feedback/feedback.service';
import { ClockService } from '@core/platform/clock.service';
import { findActivity } from '@core/quest/activities';
import { canLogOn } from '@core/quest/backfill';
import { setPlanDay, swapSessions } from '@core/quest/plan';
import { isUntickable } from '@core/quest/untick';
import { QuestStore } from '@core/quest/quest.store';
import type { IsoDate, Weekday } from '@shared/models/iso-date.models';
import type { PlanDay, WeekPlan as WeekPlanData } from '@core/models/quest.models';
import type { AddedItem } from '@shared/ui/add-item.models';
import { addDays, startOfWeek } from '@shared/util/dates';
import { ActivitySheet } from '@shared/ui/activity-sheet';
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
import { activityGroups } from './data/activity-choices.mappers';
import {
  OWN_ACTIVITY_MINUTES,
  steppedAmount,
  toPlanDayVm,
  withoutSession,
  withSession,
} from './data/plan-day.mappers';
import {
  RUN_WEEKS_AHEAD,
  steppedDistance,
  toRunWeekVm,
  weekKm,
  withDistance,
  withDrafts,
  type RunDrafts,
} from './data/run-distances.mappers';
import { toSwapMessage, toTodayVm } from './data/today.mappers';
import { MissionDays } from './ui/mission-days';
import { PlanDaySheet } from './ui/plan-day';
import type { PlanAmountStep } from './ui/plan-day.models';
import { RunDistances, type RunDistanceStep } from './ui/run-distances';
import type { RunDistanceChange } from './ui/run-distances.models';
import { WeekPlan } from './ui/week-plan';
import type { PlanSwap } from './ui/week-plan.models';

const DAYS_IN_WEEK = 7;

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
    IonModal,
    RunDistances,
    ActivitySheet,
    PlanDaySheet,
  ],
  templateUrl: './today.page.html',
  styleUrl: './today.page.scss',
})
export class TodayPage {
  private readonly store = inject(QuestStore);
  private readonly clock = inject(ClockService);
  private readonly toasts = inject(ToastService);
  private readonly feedback = inject(FeedbackService);
  private readonly router = inject(Router);

  protected readonly icons = {
    streak: flameOutline,
    add: addOutline,
    swap: swapHorizontalOutline,
  } as const;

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

  /** How many weeks after this one the Run distances sheet shows, or undefined while it's shut. */
  private readonly $runWeekOffset = signal<number | undefined>(undefined);
  /** Weeks changed in the sheet, saved together with Save. */
  private readonly $runDrafts = signal<RunDrafts>(new Map());
  protected readonly $isRunSheetOpen = computed(() => this.$runWeekOffset() !== undefined);
  private readonly $thisWeek = computed(() => startOfWeek(this.store.$today()));
  private readonly $runWeekOf = computed(() =>
    addDays(this.$thisWeek(), DAYS_IN_WEEK * (this.$runWeekOffset() ?? 0)),
  );
  protected readonly $runWeek = computed(() =>
    toRunWeekVm(
      this.store.$data(),
      this.$runDrafts(),
      this.$runWeekOf(),
      this.$thisWeek(),
      this.store.$today(),
    ),
  );

  /** Which activity sheet is open: adding a session, swapping a planned one, or none. */
  protected readonly $sessionSheet = signal<'add' | 'swap' | undefined>(undefined);
  protected readonly $activityGroups = computed(() => activityGroups(this.store.$data()));

  protected readonly ownMinutes = OWN_ACTIVITY_MINUTES;
  /** The weekday open in the plan day sheet and its sessions as edited, or undefined while shut. */
  private readonly $planDraft = signal<{ weekday: Weekday; day: PlanDay } | undefined>(undefined);
  protected readonly $planDay = computed(() => {
    const draft = this.$planDraft();
    return draft && toPlanDayVm(this.store.$data(), draft.weekday, draft.day, this.$vm().week);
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
  protected async swapDays(swap: PlanSwap, edited?: WeekPlanData): Promise<void> {
    const data = this.store.$data();
    const before = data.settings.plan;
    const from = edited ?? before;
    this.store.changePlan(swapSessions(from, swap.from, swap.to));
    if ((await this.toasts.showUndo(toSwapMessage(data, from, swap))) === 'undo') {
      this.store.changePlan(before);
    }
  }

  protected openSessionSheet(mode: 'add' | 'swap'): void {
    this.$sessionSheet.set(mode);
  }

  protected closeSessionSheet(): void {
    this.$sessionSheet.set(undefined);
  }

  /**
   * Opens Log on the activity picked, for the day shown. Once logged it counts on that day: in
   * place of a planned session still open, or as an extra one.
   */
  protected async logSession(activity: string): Promise<void> {
    this.closeSessionSheet();
    const day = this.$day();
    const dayParam = day === this.store.$today() ? {} : { day };
    await this.router.navigate(['/today/log'], { queryParams: { activity, ...dayParam } });
  }

  protected openPlanDay(weekday: Weekday): void {
    this.$planDraft.set({ weekday, day: this.store.$data().settings.plan[weekday] });
  }

  /** Shuts the sheet; anything not saved is dropped. */
  protected closePlanDay(): void {
    this.$planDraft.set(undefined);
  }

  private editPlanDay(edit: (day: PlanDay) => PlanDay): void {
    this.$planDraft.update((draft) => draft && { ...draft, day: edit(draft.day) });
  }

  protected stepPlanAmount(step: PlanAmountStep): void {
    const data = this.store.$data();
    this.editPlanDay((day) => steppedAmount(data, day, step.index, step.direction));
  }

  protected removePlanSession(index: number): void {
    this.editPlanDay((day) => withoutSession(day, index));
  }

  protected addPlanSession(activity: string): void {
    const id = findActivity(this.store.$data(), activity);
    if (id !== undefined) {
      this.editPlanDay((day) => withSession(day, id));
    }
  }

  /** Makes an activity of one's own and adds it to the day. */
  protected createActivity(item: AddedItem): void {
    const id = this.store.addActivity({ name: item.name, targetMinutes: Number(item.choice) });
    this.editPlanDay((day) => withSession(day, id));
  }

  protected restPlanDay(): void {
    this.editPlanDay(() => []);
  }

  /** Swaps this day, as edited, with another. Undo puts both back. */
  protected async swapPlanDay(other: Weekday): Promise<void> {
    const draft = this.$planDraft();
    if (!draft) {
      return;
    }
    this.closePlanDay();
    const edited = setPlanDay(this.store.$data().settings.plan, draft.weekday, draft.day);
    await this.swapDays({ from: draft.weekday, to: other }, edited);
  }

  protected savePlanDay(): void {
    const draft = this.$planDraft();
    this.closePlanDay();
    if (!draft) {
      return;
    }
    const plan = this.store.$data().settings.plan;
    this.store.changePlan(setPlanDay(plan, draft.weekday, draft.day));
    this.feedback.give('tick');
  }

  protected openRunSheet(): void {
    this.$runDrafts.set(new Map());
    this.$runWeekOffset.set(0);
  }

  /** Shuts the sheet; anything not saved is dropped. */
  protected closeRunSheet(): void {
    this.$runWeekOffset.set(undefined);
  }

  protected showRunWeek(by: 1 | -1): void {
    this.$runWeekOffset.update((offset) =>
      Math.min(RUN_WEEKS_AHEAD, Math.max(0, (offset ?? 0) + by)),
    );
  }

  protected stepRun(step: RunDistanceStep): void {
    const shown = withDrafts(this.store.$data(), this.$runDrafts());
    const km = weekKm(shown, this.$runWeekOf())[step.index] ?? 0;
    this.setRun({ index: step.index, value: steppedDistance(shown, km, step.direction) });
  }

  protected setRun(change: RunDistanceChange): void {
    const weekOf = this.$runWeekOf();
    const shown = withDrafts(this.store.$data(), this.$runDrafts());
    const km = withDistance(shown, weekOf, change.index, change.value);
    this.$runDrafts.update((drafts) => new Map(drafts).set(weekOf, km));
  }

  protected saveRuns(): void {
    for (const [weekOf, km] of [...this.$runDrafts()].sort(([a], [b]) => (a < b ? -1 : 1))) {
      this.store.setRunWeek(weekOf, km);
    }
    this.closeRunSheet();
    if (this.$runDrafts().size > 0) {
      this.feedback.give('tick');
      void this.toasts.show('Run distances saved', 'success');
    }
  }
}
