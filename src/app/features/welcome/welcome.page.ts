import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { map } from 'rxjs';
import { IonButton, IonContent, IonHeader, IonInput, NavController } from '@ionic/angular';
import { QuestStore } from '@core/quest/quest.store';
import { PageTitle } from '@shared/ui/page-title';
import { SegmentedSwitch } from '@shared/ui/segmented-switch';
import { bodyWeightInputUnit } from '@shared/util/units';
import { parseWeightUnit, toWelcomeWeights, WELCOME_UNITS } from './data/welcome.mappers';
import type { WelcomeFormValue } from './data/welcome.models';

/**
 * The first screen of a new install, and after Start again: today's weight and the goal weight.
 * There's no Back: the app has nothing to go back to until it's set up.
 */
@Component({
  selector: 'app-welcome-page',
  imports: [
    IonHeader,
    IonContent,
    IonInput,
    IonButton,
    ReactiveFormsModule,
    PageTitle,
    SegmentedSwitch,
  ],
  templateUrl: './welcome.page.html',
  styleUrl: './welcome.page.scss',
})
export class WelcomePage {
  private readonly store = inject(QuestStore);
  private readonly nav = inject(NavController);

  protected readonly units = WELCOME_UNITS;
  protected readonly $unit = computed(() => this.store.$data().settings.units.bodyWeight);
  protected readonly $inputUnit = computed(() => bodyWeightInputUnit(this.$unit()));

  protected readonly form = new FormGroup({
    current: new FormControl<number | null>(null),
    goal: new FormControl<number | null>(null),
  });

  private readonly $value = toSignal(
    this.form.valueChanges.pipe(map((): WelcomeFormValue => this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );

  protected readonly $weights = computed(() => toWelcomeWeights(this.$value(), this.$unit()));

  protected chooseUnit(id: string): void {
    const bodyWeight = parseWeightUnit(id);
    const units = this.store.$data().settings.units;
    if (bodyWeight && bodyWeight !== units.bodyWeight) {
      this.store.changeSettings({ units: { ...units, bodyWeight } });
    }
  }

  protected async start(): Promise<void> {
    const weights = this.$weights();
    if (!weights) {
      this.form.markAllAsTouched();
      return;
    }
    this.store.setUp(weights.currentKg, weights.goalKg);
    await this.nav.navigateRoot('/today');
  }
}
