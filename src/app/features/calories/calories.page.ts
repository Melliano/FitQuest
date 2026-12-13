import { Component, computed, inject } from '@angular/core';
import {
  type ValidatorFn,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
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
import { ClockService } from '@core/platform/clock.service';
import { POINTS } from '@core/quest/rules';
import { QuestStore } from '@core/quest/quest.store';
import { PageTitle } from '@shared/ui/page-title';
import { formatPoints } from '@shared/util/format';
import { toCaloriesVm } from './data/calories.mappers';
import { CalorieRing } from './ui/calorie-ring';
import { WeekChart } from './ui/week-chart';

/** Wrapped so the validator isn't passed around as an unbound method. */
const required: ValidatorFn = (control) => Validators.required(control);

/** Calories: today's total from a food app, against the goal, and the week so far. */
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
  ],
  templateUrl: './calories.page.html',
  styleUrl: './calories.page.scss',
})
export class CaloriesPage {
  private readonly store = inject(QuestStore);
  private readonly clock = inject(ClockService);
  private readonly toasts = inject(ToastService);

  /** Set when opened from Today; undefined at the top of the tab. */
  protected readonly back = backLink();

  protected readonly $vm = computed(() => toCaloriesVm(this.store.$data(), this.store.$today()));
  protected readonly kcal = new FormControl<number | null>(null, [
    required,
    Validators.min(0),
    Validators.max(20000),
  ]);
  protected readonly form = new FormGroup({ kcal: this.kcal });
  protected readonly logReward = `Logging it earns +${POINTS.logCalories}. Update it as often as you like.`;

  ionViewWillEnter(): void {
    this.clock.refresh();
    this.kcal.reset(this.$vm().loggedKcal ?? null);
  }

  protected async save(): Promise<void> {
    const kcal = this.kcal.value;
    if (this.kcal.invalid || kcal === null) {
      this.kcal.markAsTouched();
      return;
    }
    const earned = this.store.log({ kind: 'calories', kcal: Math.round(kcal) });
    await this.toasts.show(
      earned.total > 0 ? `Calories saved · ${formatPoints(earned.total)} pts` : 'Calories updated',
      'success',
    );
  }
}
