import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { map } from 'rxjs';
import { IonButton, IonContent, IonHeader, IonInput, NavController } from '@ionic/angular';
import { SegmentedSwitch } from '@shared/ui/segmented-switch';
import { StepHeader } from '@shared/ui/step-header';
import { bodyWeightInputUnit, bodyWeightToInput } from '@shared/util/units';
import { OnboardingStore } from './data/onboarding.store';
import {
  ONBOARDING_STEPS,
  parseWeightUnit,
  stepHref,
  toWelcomeWeights,
  WELCOME_UNITS,
} from './data/welcome.mappers';
import type { WelcomeFormValue } from './data/welcome.models';

/**
 * Onboarding step 1, the first screen of a new install and after Start again: today's weight and
 * the goal weight. There's no Back: the app has nothing to go back to until it's set up.
 */
@Component({
  selector: 'app-welcome-page',
  imports: [
    IonHeader,
    IonContent,
    IonInput,
    IonButton,
    ReactiveFormsModule,
    SegmentedSwitch,
    StepHeader,
  ],
  templateUrl: './welcome.page.html',
  styleUrl: './step.page.scss',
})
export class WelcomePage {
  private readonly onboarding = inject(OnboardingStore);
  private readonly nav = inject(NavController);

  protected readonly total = ONBOARDING_STEPS.length;
  protected readonly units = WELCOME_UNITS;
  protected readonly $unit = computed(() => this.onboarding.$draft().bodyWeightUnit);
  protected readonly $inputUnit = computed(() => bodyWeightInputUnit(this.$unit()));

  /** Coming back from step 2 shows what was typed. */
  private readonly typed = this.onboarding.$draft().weights;
  protected readonly form = new FormGroup({
    current: new FormControl<number | null>(
      this.typed ? bodyWeightToInput(this.typed.currentKg, this.$unit()) : null,
    ),
    goal: new FormControl<number | null>(
      this.typed ? bodyWeightToInput(this.typed.goalKg, this.$unit()) : null,
    ),
  });

  private readonly $value = toSignal(
    this.form.valueChanges.pipe(map((): WelcomeFormValue => this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );

  protected readonly $weights = computed(() => toWelcomeWeights(this.$value(), this.$unit()));

  protected chooseUnit(id: string): void {
    const bodyWeightUnit = parseWeightUnit(id);
    if (bodyWeightUnit) {
      this.onboarding.update({ bodyWeightUnit });
    }
  }

  protected async next(): Promise<void> {
    const weights = this.$weights();
    if (!weights) {
      this.form.markAllAsTouched();
      return;
    }
    this.onboarding.update({ weights });
    await this.nav.navigateForward(stepHref('pace'));
  }
}
