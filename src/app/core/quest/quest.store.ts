import { Injectable, computed, inject, signal } from '@angular/core';
import type { PointsPreview } from '@core/models/points.models';
import type {
  EntryId,
  Exercise,
  ExerciseDraft,
  LiftInProgress,
  QuestData,
  QuestEntryDraft,
  QuestSetup,
  QuestSettings,
  Treat,
  WeekPlan,
} from '@core/models/quest.models';
import { ClockService } from '@core/platform/clock.service';
import type { IsoDate } from '@shared/models/iso-date.models';
import { startOfWeek } from '@shared/util/dates';
import { canLogOn } from './backfill';
import { emptyQuest, toEntryId } from './defaults';
import { parseBackup, toBackup, type QuestBackup } from './backup';
import { applyEntry, redeemTreat, type RedeemResult } from './entries';
import { addExercise, archiveExercise, changeSettings, updateExercise } from './exercises';
import { dropLiftProgress, keepLiftProgress } from './lift-progress';
import { addActivity, type CustomActivityDraft } from './activities';
import { changePlan } from './plan';
import { removeTreat, restoreTreat, updateTreat, type TreatDraft } from './treats';
import { previewPoints } from './preview';
import { toggleRestDay } from './rest';
import { setRunWeek } from './run-plan';
import { pointsSummary } from './totals';
import { QuestRepository } from './quest.repository';
import {
  isEmptyUntick,
  restoreUnticked,
  type Unticked,
  type UntickableMission,
  untickMission,
} from './untick';

/**
 * The one owner of FitQuest's data (§4.2). It's app-wide (`root`) because every tab reads the same
 * points, entries and treats. Business rules live in the pure functions beside it.
 */
@Injectable({ providedIn: 'root' })
export class QuestStore {
  private readonly repository = inject(QuestRepository);
  private readonly clock = inject(ClockService);

  private readonly $dataState = signal<QuestData>(emptyQuest());

  /** The saved data. `load()` fills it at start-up (app.config.ts). */
  readonly $data = this.$dataState.asReadonly();
  readonly $today = this.clock.$today;
  readonly $summary = computed(() => pointsSummary(this.$data(), this.$today()));

  /** What logging `draft` for `day` (today unless said) would earn, without saving it. */
  preview(draft: QuestEntryDraft, day: IsoDate = this.$today()): PointsPreview {
    const today = this.$today();
    const before = this.$data();
    const after = applyEntry(before, draft, day, this.newId());
    return previewPoints(before, after, day, today);
  }

  /**
   * Saves `draft` for `day`: today, or a missed day up to a week back. It counts for that day, as if
   * logged on time. A day outside that range saves nothing.
   */
  log(draft: QuestEntryDraft, day: IsoDate = this.$today()): PointsPreview {
    const today = this.$today();
    if (!canLogOn(day, today)) {
      return { lines: [], total: 0 };
    }
    const before = this.$data();
    const after = applyEntry(before, draft, day, this.newId());
    const earned = previewPoints(before, after, day, today);
    // A completed lift day is no longer in progress.
    this.commit(draft.kind === 'lift' ? dropLiftProgress(after, day) : after);
    return earned;
  }

  /**
   * Keeps a lift day as it's being logged, set by set, so leaving Log doesn't lose it. It earns
   * nothing until `log()` completes it.
   */
  saveLiftProgress(progress: LiftInProgress): void {
    if (canLogOn(progress.date, this.$today())) {
      this.commit(keepLiftProgress(this.$data(), progress, this.$today()));
    }
  }

  /** Forgets the lift day in progress on `day`. */
  clearLiftProgress(day: IsoDate): void {
    this.commit(dropLiftProgress(this.$data(), day));
  }

  /** Whether saving `draft` for `day` would take the balance below zero (fixing an old day down). */
  wouldOverspend(draft: QuestEntryDraft, day: IsoDate): boolean {
    const after = applyEntry(this.$data(), draft, day, this.newId());
    return pointsSummary(after, this.$today()).balance < 0 && this.$summary().balance >= 0;
  }

  redeem(treatId: EntryId): RedeemResult {
    const result = redeemTreat(
      this.$data(),
      treatId,
      this.$summary().balance,
      this.$today(),
      this.newId(),
    );
    if (result.status === 'redeemed') {
      this.commit(result.data);
    }
    return result;
  }

  addTreat(title: string, cost: number): Treat {
    const treat: Treat = { id: this.newId(), title, cost };
    const data = this.$data();
    this.commit({ ...data, treats: [...data.treats, treat] });
    return treat;
  }

  /** A new name or cost. Past cash-ins keep the price paid. */
  updateTreat(treatId: EntryId, draft: TreatDraft): void {
    this.commit(updateTreat(this.$data(), treatId, draft));
  }

  removeTreat(treatId: EntryId): void {
    this.commit(removeTreat(this.$data(), treatId));
  }

  /** Puts back a treat that was just deleted (Undo). */
  restoreTreat(treat: Treat): void {
    this.commit(restoreTreat(this.$data(), treat));
  }

  /**
   * Marks a planned rest day as rested, or takes the mark off: today, or a missed day up to a week
   * back. Any other day is left alone.
   */
  toggleRest(day: IsoDate = this.$today()): void {
    const data = this.$data();
    if (!canLogOn(day, this.$today())) {
      return;
    }
    const changed = toggleRestDay(data, day);
    if (changed !== data) {
      this.commit(changed);
    }
  }

  /**
   * Unticks one of a day's missions (today's, or a missed day's up to a week back) by taking away
   * what was logged for it. Returns what went, for Undo, or undefined when there was nothing to take.
   */
  untickMission(mission: UntickableMission, day: IsoDate = this.$today()): Unticked | undefined {
    if (!canLogOn(day, this.$today())) {
      return undefined;
    }
    const { data, removed } = untickMission(this.$data(), mission, day);
    if (isEmptyUntick(removed)) {
      return undefined;
    }
    this.commit(data);
    return removed;
  }

  /** Undo for `untickMission`. */
  restoreUnticked(removed: Unticked): void {
    this.commit(restoreUnticked(this.$data(), removed));
  }

  /** Uses `plan` from today on. Past days keep the plan they had, and their points. */
  changePlan(plan: WeekPlan): void {
    const data = this.$data();
    const changed = changePlan(data, plan, this.$today());
    if (changed !== data) {
      this.commit(changed);
    }
  }

  /**
   * Plans the distances (km, in run order) for the week starting `weekOf`, and for the weeks after
   * it that have none of their own. Weeks already over are left alone.
   */
  setRunWeek(weekOf: IsoDate, km: readonly number[]): void {
    if (weekOf >= startOfWeek(this.$today())) {
      this.commit(setRunWeek(this.$data(), weekOf, km));
    }
  }

  /** An activity of the person's own, logged by time: "Spin class", 45 min. */
  addActivity(draft: CustomActivityDraft): EntryId {
    const id = this.newId();
    this.commit(addActivity(this.$data(), draft, id));
    return id;
  }

  addExercise(draft: ExerciseDraft): Exercise['id'] {
    const id = this.newId();
    this.commit(addExercise(this.$data(), draft, id));
    return id;
  }

  updateExercise(id: EntryId, draft: ExerciseDraft): void {
    this.commit(updateExercise(this.$data(), id, draft));
  }

  /** Off the list; its history and bests stay. */
  archiveExercise(id: EntryId): void {
    this.commit(archiveExercise(this.$data(), id));
  }

  /** Units, theme, reminders, sounds, calorie and weight goals. The plan has `changePlan`. */
  changeSettings(changes: Partial<Omit<QuestSettings, 'plan' | 'pastPlans'>>): void {
    this.commit(changeSettings(this.$data(), changes));
  }

  /** Everything, as a file to keep somewhere safe. */
  exportBackup(): QuestBackup {
    return toBackup(this.$data(), this.$today());
  }

  /** Replaces all data with a backup file's. Leaves the data alone if the file isn't one. */
  importBackup(text: string): 'imported' | 'unreadable' {
    const data = parseBackup(text);
    if (data === undefined) {
      return 'unreadable';
    }
    this.commit(data);
    return 'imported';
  }

  /**
   * Onboarding's answers, saved in one go: today's weight becomes the first weigh-in and the start
   * weight the milestones count down from, beside the goal, its aim and the calorie goal.
   */
  setUp(setup: QuestSetup): void {
    const data = this.$data();
    const withWeight = applyEntry(
      data,
      { kind: 'weigh-in', kg: setup.currentKg },
      this.$today(),
      this.newId(),
    );
    const settings = withWeight.settings;
    this.commit({
      ...withWeight,
      exercises: setup.exercises,
      treats: withWeight.treats.filter((t) => setup.treatIds.includes(t.id)),
      settings: {
        ...settings,
        plan: setup.plan,
        startWeightKg: setup.currentKg,
        goalWeightKg: setup.goalKg,
        weightGoalAim: setup.weightGoalAim,
        calorieGoal: setup.calorieGoal,
        units: {
          bodyWeight: setup.bodyWeightUnit,
          lifts: setup.liftUnit,
          distance: setup.distanceUnit,
        },
        theme: setup.theme,
        reminders: setup.reminders,
        steps: setup.steps,
      },
    });
  }

  /** Deletes everything and goes back to how a new install starts. */
  startAgain(): void {
    this.commit(emptyQuest());
  }

  async load(): Promise<void> {
    this.$dataState.set(await this.repository.load());
  }

  private commit(data: QuestData): void {
    this.$dataState.set(data);
    // The screen updates at once; a failed save reaches the global error handler.
    void this.repository.save(data);
  }

  private newId(): EntryId {
    return toEntryId(this.clock.newId());
  }
}
