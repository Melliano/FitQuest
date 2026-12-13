import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { IonButton, IonContent, IonHeader, IonInput, NavController } from '@ionic/angular';
import { SegmentedSwitch } from '@shared/ui/segmented-switch';
import { StepHeader } from '@shared/ui/step-header';
import { OnboardingStore } from './data/onboarding.store';
import { CALORIE_PICKS, ONBOARDING_STEPS, stepHref, toCalorieGoal } from './data/welcome.mappers';

/** Onboarding step 3: the daily calorie goal, typed or picked. Finish saves everything. */
@Component({
  selector: 'app-calories-goal-page',
  imports: [
    IonHeader,
    IonContent,
    IonInput,
    IonButton,
    ReactiveFormsModule,
    SegmentedSwitch,
    StepHeader,
  ],
  templateUrl: './calories-goal.page.html',
  styleUrl: './step.page.scss',
})
export class CaloriesGoalPage {
  private readonly onboarding = inject(OnboardingStore);
  private readonly nav = inject(NavController);

  protected readonly total = ONBOARDING_STEPS.length;
  protected readonly back = stepHref('pace');
  protected readonly picks = CALORIE_PICKS;

  protected readonly form = new FormGroup({
    kcal: new FormControl<number | null>(this.onboarding.$draft().calorieGoal),
  });

  private readonly $typed = toSignal(this.form.controls.kcal.valueChanges, {
    initialValue: this.form.controls.kcal.value,
  });
  protected readonly $kcal = computed(() => toCalorieGoal(this.$typed()));
  protected readonly $picked = computed(() => String(this.$kcal() ?? ''));

  protected pick(id: string): void {
    this.form.controls.kcal.setValue(Number(id));
  }

  protected async finish(): Promise<void> {
    const calorieGoal = this.$kcal();
    if (calorieGoal === undefined) {
      this.form.markAllAsTouched();
      return;
    }
    this.onboarding.update({ calorieGoal });
    const saved = this.onboarding.finish();
    await this.nav.navigateRoot(saved ? '/today' : stepHref(''));
  }
}
