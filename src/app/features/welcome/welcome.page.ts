import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { map } from 'rxjs';
import { IonButton, IonContent, IonHeader, IonInput, NavController } from '@ionic/angular';
import { ToastService } from '@core/error/toast.service';
import { FileShareService } from '@core/platform/file-share.service';
import { QuestStore } from '@core/quest/quest.store';
import { isSetUp } from '@core/quest/setup.guard';
import { assertNever } from '@shared/util/assert-never';
import { FilePickButton } from '@shared/ui/file-pick-button';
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
 * the goal weight. There's no Back: the app has nothing to go back to until it's set up. Someone
 * who used FitQuest before can skip the steps and restore a backup instead.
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
    FilePickButton,
  ],
  templateUrl: './welcome.page.html',
  styleUrl: './step.page.scss',
})
export class WelcomePage {
  private readonly onboarding = inject(OnboardingStore);
  private readonly nav = inject(NavController);
  private readonly store = inject(QuestStore);
  private readonly files = inject(FileShareService);
  private readonly toasts = inject(ToastService);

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

  /**
   * Restores a backup in place of the steps. Nothing is set up yet, so there's nothing to lose and
   * no need to ask first. A backup with no weigh-ins still needs today's weight to finish.
   */
  protected async restore(file: File): Promise<void> {
    const text = await this.files.readTextFile(file);
    const result = this.store.importBackup(text);
    switch (result) {
      case 'imported':
        break;
      case 'unreadable':
        await this.toasts.show("That file isn't a FitQuest backup.", 'warning');
        return;
      default:
        assertNever(result);
    }
    if (!isSetUp(this.store.$data())) {
      await this.toasts.show("Backup restored. Add today's weight to finish.", 'success');
      return;
    }
    await this.nav.navigateRoot('/today');
    await this.toasts.show('Backup restored', 'success');
  }
}
