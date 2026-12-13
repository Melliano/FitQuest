import { Component, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { map } from 'rxjs';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonToolbar,
  NavController,
} from '@ionic/angular';
import { ToastService } from '@core/error/toast.service';
import { backLink } from '@core/layout/back-link';
import { PACES, paceOptions } from '@core/quest/pace';
import { QuestStore } from '@core/quest/quest.store';
import { PageTitle } from '@shared/ui/page-title';
import { SegmentedSwitch } from '@shared/ui/segmented-switch';
import type { SegmentOption } from '@shared/ui/segmented-switch.models';
import { bodyWeightInputUnit } from '@shared/util/units';
import { toGoalPlanVm, toWeightGoal, toWeightGoalForm } from './data/weight-goal.mappers';
import type { AimBy, WeightGoalFormValue } from './data/weight.models';

const AIMS: readonly (SegmentOption & { readonly id: AimBy })[] = [
  { id: 'date', label: 'A date' },
  { id: 'pace', label: 'A pace' },
];

/** The weight goal: the goal weight, and whether to aim for a date or a pace. */
@Component({
  selector: 'app-weight-goal-page',
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonContent,
    IonInput,
    IonButton,
    ReactiveFormsModule,
    PageTitle,
    SegmentedSwitch,
  ],
  templateUrl: './weight-goal.page.html',
  styleUrl: './weight-goal.page.scss',
})
export class WeightGoalPage {
  private readonly store = inject(QuestStore);
  private readonly toasts = inject(ToastService);
  private readonly nav = inject(NavController);

  protected readonly back = backLink();

  protected readonly aims = AIMS;
  protected readonly $unit = computed(() => this.store.$data().settings.units.bodyWeight);
  protected readonly $inputUnit = computed(() => bodyWeightInputUnit(this.$unit()));
  protected readonly $paces = computed(() => paceOptions(this.$unit()));

  protected readonly form = new FormGroup({
    goal: new FormControl<number | null>(null),
    by: new FormControl<AimBy>('date', { nonNullable: true }),
    date: new FormControl('', { nonNullable: true }),
    kgPerWeek: new FormControl(0, { nonNullable: true }),
  });

  private readonly $value = toSignal(
    this.form.valueChanges.pipe(map((): WeightGoalFormValue => this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );

  protected readonly $by = computed(() => this.$value().by);
  protected readonly $pace = computed(() => String(this.$value().kgPerWeek));
  protected readonly $plan = computed(() =>
    toGoalPlanVm(this.store.$data(), this.$value(), this.store.$today()),
  );

  /** Fills the form from the saved goal until it's touched. */
  private readonly fill = effect(() => {
    const value = toWeightGoalForm(this.store.$data(), this.store.$today());
    if (this.form.pristine) {
      this.form.setValue(value);
    }
  });

  protected chooseAim(id: string): void {
    const aim = AIMS.find((a) => a.id === id);
    if (aim) {
      this.form.controls.by.setValue(aim.id);
      this.form.markAsDirty();
    }
  }

  protected choosePace(id: string): void {
    const pace = PACES.find((p) => String(p.kgPerWeek) === id);
    if (pace) {
      this.form.controls.kgPerWeek.setValue(pace.kgPerWeek);
      this.form.markAsDirty();
    }
  }

  protected async save(): Promise<void> {
    const goal = toWeightGoal(this.$value(), this.$unit(), this.store.$today());
    if (!goal) {
      this.form.markAllAsTouched();
      return;
    }
    this.store.changeSettings({ goalWeightKg: goal.goalKg, weightGoalAim: goal.aim });
    await this.toasts.show('Weight goal saved', 'success');
    // Straight back to where the goal was opened from: Weight, or Settings.
    await this.nav.navigateBack(this.back?.href ?? '/goals/weight');
  }
}
