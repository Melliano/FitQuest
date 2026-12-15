import { Component, computed, inject, input, signal } from '@angular/core';
import {
  type ValidatorFn,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  AlertController,
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonToolbar,
} from '@ionic/angular';
import { backLink } from '@core/layout/back-link';
import { ToastService } from '@core/error/toast.service';
import { cheer } from '@core/feedback/cheers';
import { FeedbackService } from '@core/feedback/feedback.service';
import { ClockService } from '@core/platform/clock.service';
import { parseLoggableDay } from '@core/quest/backfill';
import { POINTS } from '@core/quest/rules';
import { QuestStore } from '@core/quest/quest.store';
import type { IsoDate } from '@shared/models/iso-date.models';
import { DayPicker } from '@shared/ui/day-picker';
import { PageTitle } from '@shared/ui/page-title';
import { PillButton } from '@shared/ui/pill-button';
import { formatPoints } from '@shared/util/format';
import { toCaloriesVm } from './data/calories.mappers';
import { CalorieRing } from './ui/calorie-ring';
import { WeekChart } from './ui/week-chart';

/** Wrapped so the validator isn't passed around as an unbound method. */
const required: ValidatorFn = (control) => Validators.required(control);

/**
 * Calories: today's total from a food app, against the goal, and the week so far. A missed day in
 * the last week can be picked and filled in.
 */
@Component({
  selector: 'app-calories-page',
  imports: [
    IonBackButton,
    IonButtons,
    IonToolbar,
    IonHeader,
    IonContent,
    IonInput,
    IonButton,
    ReactiveFormsModule,
    PageTitle,
    CalorieRing,
    WeekChart,
    DayPicker,
    PillButton,
  ],
  templateUrl: './calories.page.html',
  styleUrl: './calories.page.scss',
})
export class CaloriesPage {
  private readonly store = inject(QuestStore);
  private readonly clock = inject(ClockService);
  private readonly toasts = inject(ToastService);
  private readonly alerts = inject(AlertController);
  private readonly feedback = inject(FeedbackService);

  /** Set when opened from Today; undefined at the top of the tab. */
  protected readonly back = backLink();

  /**
   * `?day=2026-12-15` to open on a missed day, as a mission on Today sends when it's showing an
   * earlier day. Ignored when it isn't a day that can still be filled in.
   */
  readonly day = input<string>();

  /** The day picked, or undefined for today (so it follows the date past midnight). */
  private readonly $pickedState = signal<IsoDate | undefined>(undefined);
  protected readonly $vm = computed(() =>
    toCaloriesVm(
      this.store.$data(),
      this.store.$today(),
      this.$pickedState() ?? this.store.$today(),
    ),
  );
  protected readonly kcal = new FormControl<number | null>(null, [
    required,
    Validators.min(0),
    Validators.max(20000),
  ]);
  protected readonly form = new FormGroup({ kcal: this.kcal });
  protected readonly logReward = `Logging it earns +${POINTS.logCalories}. Update it as often as you like.`;

  ionViewWillEnter(): void {
    this.clock.refresh();
    this.$pickedState.set(parseLoggableDay(this.day(), this.store.$today()));
    this.kcal.reset(this.$vm().loggedKcal ?? null);
  }

  protected pickDay(day: IsoDate): void {
    this.$pickedState.set(day === this.store.$today() ? undefined : day);
    this.kcal.reset(this.$vm().loggedKcal ?? null);
  }

  protected async save(): Promise<void> {
    const kcal = this.kcal.value;
    if (this.kcal.invalid || kcal === null) {
      this.kcal.markAsTouched();
      return;
    }
    const { day, savedName } = this.$vm();
    const draft = { kind: 'calories', kcal: Math.round(kcal) } as const;
    if (this.store.wouldOverspend(draft, day) && !(await this.confirmOverspend())) {
      return;
    }
    const earned = this.store.log(draft, day);
    this.feedback.give(earned.total > 0 ? 'earn' : 'tick');
    const what =
      day === this.store.$today()
        ? cheer(draft, this.store.$data().calories.length)
        : `${savedName} saved`;
    await this.toasts.show(
      earned.total > 0 ? `${what} · ${formatPoints(earned.total)} pts` : `${savedName} updated`,
      'success',
    );
  }

  /** Lowering an old day can take back points already spent on treats. */
  private async confirmOverspend(): Promise<boolean> {
    const alert = await this.alerts.create({
      header: 'This takes back points',
      message: 'Points from that day are already spent, so your balance would go below zero.',
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        { text: 'Save anyway', role: 'confirm' },
      ],
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    return role === 'confirm';
  }
}
