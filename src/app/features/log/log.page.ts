import { Component, computed, inject, input, type OnInit, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { map } from 'rxjs';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonModal,
  IonTitle,
  IonToolbar,
  NavController,
} from '@ionic/angular';
import { flameOutline, footstepsOutline, scaleOutline } from 'ionicons/icons';
import { backLink } from '@core/layout/back-link';
import type { Effort, ExerciseDraft, LiftSession, QuestData } from '@core/models/quest.models';
import {
  activityInfo,
  CARDIO_ACTIVITIES,
  LIFT_ACTIVITIES,
  TIMED_ACTIVITIES,
} from '@core/quest/activities';
import { goalIconSvg } from '@core/quest/icons';
import { SESSION_POINTS } from '@core/quest/sessions';
import { ToastService } from '@core/error/toast.service';
import { cheer } from '@core/feedback/cheers';
import { FeedbackService } from '@core/feedback/feedback.service';
import { parseLoggableDay } from '@core/quest/backfill';
import { liftProgressOn } from '@core/quest/lift-progress';
import { customExerciseDraft, suggestionDraft } from '@core/quest/exercises';
import { liftLabel } from '@core/quest/labels';
import { QuestStore } from '@core/quest/quest.store';
import { EQUIPMENT, parseEquipment } from '@core/quest/setting-options';
import type { IsoDate } from '@shared/models/iso-date.models';
import type { AddedItem } from '@shared/ui/add-item.models';
import { DayPicker } from '@shared/ui/day-picker';
import { Notice } from '@shared/ui/notice';
import { PageTitle } from '@shared/ui/page-title';
import { SegmentedSwitch } from '@shared/ui/segmented-switch';
import type { SegmentOption } from '@shared/ui/segmented-switch.models';
import { formatShortDate } from '@shared/util/dates';
import { formatPoints } from '@shared/util/format';
import { bodyWeightInputUnit } from '@shared/util/units';
import {
  addExercise,
  addSet,
  changeSet,
  fromLiftProgress,
  removeExercise,
  startSession,
  toExerciseCardVm,
  toggleSet,
  toLiftProgress,
  toLiftSets,
  toPickerRows,
  toSuggestionRows,
  updateExerciseState,
} from './data/lift-log.mappers';
import type { ExerciseCardVm, ExerciseLogState, SetChange } from './data/lift-log.models';
import {
  fieldsFor,
  liftSessionOf,
  parseLogOption,
  plannedDistanceInput,
  plannedMinutesInput,
  toDayNote,
  toRunPlanNote,
  toDraft,
  toLogDays,
  toPointsPreviewVm,
} from './data/log.mappers';
import type { LogFormValue, LogOption } from './data/log.models';
import { ActivityPicker } from './ui/activity-picker';
import { ExerciseCard } from './ui/exercise-card';
import { ExercisePicker } from './ui/exercise-picker';
import type { ActivityOptionVm } from './ui/activity-picker.models';

type LogOptionVm = ActivityOptionVm & { readonly id: LogOption };

/**
 * Everything Log can record: run first, the lift days, other cardio, yoga and the like, the
 * person's own activities, then steps, calories and the weigh-in.
 */
function logOptions(data: QuestData): readonly LogOptionVm[] {
  const activities = [
    'run' as const,
    ...LIFT_ACTIVITIES,
    ...CARDIO_ACTIVITIES.filter((a) => a !== 'run'),
    ...TIMED_ACTIVITIES,
    ...data.activities.map((a) => a.id),
  ].map((id): LogOptionVm => {
    const info = activityInfo(data, id);
    return { id, label: info.name, icon: goalIconSvg(info.icon), isFood: false };
  });
  return [
    ...activities,
    { id: 'steps', label: 'Steps', icon: footstepsOutline, isFood: false },
    { id: 'calories', label: 'Calories', icon: flameOutline, isFood: true },
    { id: 'weigh-in', label: 'Weigh-in', icon: scaleOutline, isFood: false },
  ];
}

const EFFORTS: readonly (SegmentOption & { readonly id: Effort })[] = [
  { id: 'easy', label: 'Easy' },
  { id: 'steady', label: 'Steady' },
  { id: 'all-out', label: 'All out' },
];

/**
 * Log: record a session, a day's calories or a weigh-in, and see the points it earns first. A day
 * missed in the last week can be picked and logged for.
 */
@Component({
  selector: 'app-log-page',
  imports: [
    IonBackButton,
    IonHeader,
    IonContent,
    IonInput,
    IonButton,
    IonButtons,
    IonModal,
    IonTitle,
    IonToolbar,
    ReactiveFormsModule,
    PageTitle,
    DayPicker,
    Notice,
    ActivityPicker,
    SegmentedSwitch,
    ExerciseCard,
    ExercisePicker,
  ],
  templateUrl: './log.page.html',
  styleUrl: './log.page.scss',
})
export class LogPage implements OnInit {
  private readonly store = inject(QuestStore);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);
  private readonly nav = inject(NavController);
  private readonly feedback = inject(FeedbackService);

  /** Set when opened from Today; undefined at the top of the tab. */
  protected readonly back = backLink();

  /**
   * `?activity=` to open with one thing picked, ready to fill in: a mission on Today sends its own
   * (`calories`, `weigh-in`, `run` or the day's lift session, with its exercises).
   */
  readonly activity = input<string>();

  /** `?day=2026-12-15` to log for a missed day, as a mission on Today sends for an earlier day. */
  readonly day = input<string>();

  protected readonly $options = computed(() => logOptions(this.store.$data()));
  protected readonly efforts = EFFORTS;

  protected readonly form = new FormGroup({
    option: new FormControl<LogOption>('run', { nonNullable: true }),
    distance: new FormControl<number | null>(null),
    time: new FormControl('', { nonNullable: true }),
    effort: new FormControl<Effort>('steady', { nonNullable: true }),
    minutes: new FormControl<number | null>(null),
    steps: new FormControl<number | null>(null),
    kcal: new FormControl<number | null>(null),
    weight: new FormControl<number | null>(null),
  });

  // valueChanges can carry a partial value, so read the whole form each time it changes.
  private readonly $value = toSignal(
    this.form.valueChanges.pipe(map((): LogFormValue => this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );

  protected readonly equipment = EQUIPMENT;

  /** The day picked, or undefined for today (so it follows the date past midnight). */
  private readonly $pickedState = signal<IsoDate | undefined>(undefined);
  protected readonly $day = computed(() => this.$pickedState() ?? this.store.$today());
  protected readonly $isToday = computed(() => this.$day() === this.store.$today());
  protected readonly $days = computed(() => toLogDays(this.store.$data(), this.store.$today()));
  protected readonly $dayNote = computed(() =>
    toDayNote(this.store.$data(), this.$day(), this.store.$today()),
  );
  protected readonly $dayName = computed(() =>
    this.$isToday() ? 'Today' : formatShortDate(this.$day()),
  );
  protected readonly $submitLabel = computed(() =>
    this.$isToday() ? 'Complete mission' : `Save to ${this.$dayName()}`,
  );

  /** The exercises on a lift day and their sets, as typed. Starts from the day's list. */
  private readonly $liftState = signal<readonly ExerciseLogState[]>([]);
  private readonly $pickingState = signal(false);
  private readonly $units = computed(() => this.store.$data().settings.units);
  private readonly $liftUnit = computed(() => this.$units().lifts);
  /** "Distance (km)", "Weight (lb)": the fields are typed in the units chosen in Settings. */
  protected readonly $distanceLabel = computed(() => `Distance (${this.$units().distance})`);
  protected readonly $weightLabel = computed(
    () => `Weight (${bodyWeightInputUnit(this.$units().bodyWeight)})`,
  );

  protected readonly $option = computed(() => this.$value().option);
  protected readonly $runPlanNote = computed(() =>
    this.$option() === 'run' ? toRunPlanNote(this.store.$data(), this.$day()) : undefined,
  );
  protected readonly $fields = computed(() => fieldsFor(this.$option()));
  protected readonly $hasEffort = computed(() =>
    ['cardio', 'lift', 'timed'].includes(this.$fields()),
  );
  /** "+60 at 30 min": what a timed session needs to earn its points. */
  protected readonly $minutesHelp = computed(() => {
    const option = this.$option();
    if (
      this.$fields() !== 'timed' ||
      option === 'steps' ||
      option === 'calories' ||
      option === 'weigh-in'
    ) {
      return undefined;
    }
    const minutes = plannedMinutesInput(this.store.$data(), this.$day(), option);
    return `Earns ${formatPoints(SESSION_POINTS.timed)} at ${minutes} min`;
  });
  protected readonly $cards = computed(() =>
    this.$liftState()
      .map((state) => toExerciseCardVm(this.store.$data(), state, this.$liftUnit()))
      .filter((card): card is ExerciseCardVm => card !== undefined),
  );
  /** The lift session being logged: the picker only offers exercises for its muscles. */
  private readonly $session = computed(() => liftSessionOf(this.$option()));
  protected readonly $isPicking = computed(() => this.$pickingState() && !!this.$session());
  protected readonly $pickerTitle = computed(() => {
    const session = this.$session();
    return session ? liftLabel(session) : '';
  });
  protected readonly $pickerRows = computed(() => {
    const session = this.$session();
    return session ? toPickerRows(this.store.$data(), session, this.$liftState()) : [];
  });
  protected readonly $pickerSuggestions = computed(() => {
    const session = this.$session();
    return session ? toSuggestionRows(this.store.$data(), session) : [];
  });
  protected readonly $draft = computed(() =>
    toDraft(this.$value(), this.$units(), toLiftSets(this.$liftState(), this.$liftUnit())),
  );
  protected readonly $preview = computed(() => {
    const draft = this.$draft();
    return draft ? toPointsPreviewVm(this.store.preview(draft, this.$day())) : undefined;
  });

  ngOnInit(): void {
    const today = this.store.$today();
    const day = parseLoggableDay(this.day(), today) ?? today;
    this.$pickedState.set(day === today ? undefined : day);
    // A mission sends what to log; otherwise a lift left half done that day carries on.
    const option =
      parseLogOption(this.store.$data(), this.activity()) ??
      liftProgressOn(this.store.$data(), this.$day())?.session;
    if (option) {
      this.choose(option);
    } else {
      this.fillPlanned();
    }
  }

  protected pickDay(day: IsoDate): void {
    this.$pickedState.set(day === this.store.$today() ? undefined : day);
    // A lift picks up where that day was left, or starts afresh.
    this.startLift(liftSessionOf(this.$option()));
    this.fillPlanned();
  }

  protected choose(id: string): void {
    const option = this.$options().find((o) => o.id === id);
    if (option) {
      this.form.controls.option.setValue(option.id);
      this.startLift(liftSessionOf(option.id));
      this.fillPlanned();
    }
  }

  /**
   * Cardio starts at the distance planned for the day (the run plan's, for a run), and a timed
   * session at its target minutes, until something is typed.
   */
  private fillPlanned(): void {
    const { distance, minutes } = this.form.controls;
    const option = this.$option();
    const fields = fieldsFor(option);
    if (option === 'steps' || option === 'calories' || option === 'weigh-in') {
      return;
    }
    if (fields === 'cardio' && !distance.dirty) {
      distance.setValue(plannedDistanceInput(this.store.$data(), this.$day(), option));
    }
    if (fields === 'timed' && !minutes.dirty) {
      minutes.setValue(plannedMinutesInput(this.store.$data(), this.$day(), option));
    }
  }

  /** The session's exercises: as left when it was last being logged that day, or fresh. */
  private startLift(session: LiftSession | undefined): void {
    if (session === undefined) {
      this.$liftState.set([]);
      return;
    }
    const data = this.store.$data();
    const progress = liftProgressOn(data, this.$day(), session);
    if (progress) {
      this.form.controls.effort.setValue(progress.effort);
      this.$liftState.set(fromLiftProgress(progress, this.$liftUnit()));
    } else {
      this.$liftState.set(startSession(data, session));
    }
  }

  /**
   * Changes the lift being logged and keeps it straight away, so leaving Log (or closing the app)
   * before Complete mission doesn't lose it. It earns nothing until it's completed.
   */
  private updateLift(
    change: (states: readonly ExerciseLogState[]) => readonly ExerciseLogState[],
  ): void {
    this.$liftState.update(change);
    this.keepLift();
  }

  private keepLift(): void {
    const session = liftSessionOf(this.$option());
    if (session) {
      this.store.saveLiftProgress(
        toLiftProgress(
          this.$day(),
          session,
          this.form.controls.effort.value,
          this.$liftState(),
          this.$liftUnit(),
        ),
      );
    }
  }

  protected changeSet(id: string, change: SetChange): void {
    this.updateLift((states) =>
      updateExerciseState(states, id, (state) => changeSet(state, change)),
    );
  }

  /** A click as a set is ticked; the chord the moment it makes a new best. */
  protected tickSet(id: string, index: number): void {
    const wasBest = this.isNewBest(id);
    const wasDone = this.$liftState().find((s) => s.exerciseId === id)?.rows[index]?.isDone;
    this.updateLift((states) =>
      updateExerciseState(states, id, (state) => toggleSet(state, index)),
    );
    if (wasDone) {
      this.feedback.give('untick');
    } else {
      this.feedback.give(!wasBest && this.isNewBest(id) ? 'celebrate' : 'tick');
    }
  }

  private isNewBest(id: string): boolean {
    return this.$cards().some((card) => card.id === id && card.isNewBest);
  }

  protected addSet(id: string): void {
    this.updateLift((states) => updateExerciseState(states, id, addSet));
  }

  protected removeExercise(id: string): void {
    this.updateLift((states) => removeExercise(states, id));
  }

  protected openPicker(): void {
    this.$pickingState.set(true);
  }

  protected closePicker(): void {
    this.$pickingState.set(false);
  }

  protected pickExercise(id: string): void {
    this.updateLift((states) => addExercise(this.store.$data(), states, id));
    this.closePicker();
  }

  /** A common exercise joins the person's list for this day, then the log. */
  protected pickSuggestion(id: string): void {
    const draft = suggestionDraft(id);
    if (draft) {
      this.addToListAndLog(draft);
    }
  }

  /** A new exercise, named here, for the muscles this day works. */
  protected createExercise(item: AddedItem): void {
    const session = this.$session();
    if (session && item.name.trim() !== '') {
      this.addToListAndLog(
        customExerciseDraft(item.name, session, parseEquipment(item.choice) ?? 'barbell'),
      );
    }
  }

  private addToListAndLog(draft: ExerciseDraft): void {
    const id = this.store.addExercise(draft);
    this.pickExercise(id);
  }

  protected chooseEffort(id: string): void {
    const effort = EFFORTS.find((e) => e.id === id);
    if (effort) {
      this.form.controls.effort.setValue(effort.id);
      this.keepLift();
    }
  }

  protected async complete(): Promise<void> {
    const draft = this.$draft();
    if (!draft) {
      this.form.markAllAsTouched();
      return;
    }
    const day = this.$day();
    const what = this.$isToday()
      ? cheer(draft, this.store.$data().workouts.length)
      : `Saved to ${this.$dayName()}`;
    const earned = this.store.log(draft, day);
    this.feedback.give(earned.total > 0 ? 'earn' : 'tick');
    this.form.reset();
    this.$liftState.set([]);
    this.$pickedState.set(undefined);
    await this.toasts.show(
      earned.total > 0 ? `${what} · ${formatPoints(earned.total)} pts` : what,
      'success',
    );
    if (this.back) {
      // Opened from a mission on Today: go straight back to it.
      await this.nav.navigateBack(this.back.href);
    } else {
      await this.router.navigateByUrl('/today');
    }
  }
}
