import { Component, computed, inject } from '@angular/core';
import { IonButton, IonContent, IonHeader, NavController } from '@ionic/angular';
import { CheckList } from '@shared/ui/check-list';
import { StepHeader } from '@shared/ui/step-header';
import { SwitchRow } from '@shared/ui/switch-row';
import { formatNumber } from '@shared/util/format';
import { suggestWeek, toEnjoyItems, toggleEnjoy } from './data/enjoy.mappers';
import { OnboardingStore } from './data/onboarding.store';
import { planSummary } from './data/plan.mappers';
import { ONBOARDING_STEPS, stepHref } from './data/welcome.mappers';

/**
 * Onboarding step 4: what they enjoy, which builds a suggested week for the next step, and whether
 * daily steps are a mission.
 */
@Component({
  selector: 'app-enjoy-page',
  imports: [IonHeader, IonContent, IonButton, CheckList, StepHeader, SwitchRow],
  templateUrl: './enjoy.page.html',
  styleUrl: './step.page.scss',
})
export class EnjoyPage {
  private readonly onboarding = inject(OnboardingStore);
  private readonly nav = inject(NavController);

  protected readonly total = ONBOARDING_STEPS.length;
  protected readonly back = stepHref('calories');

  private readonly $draft = this.onboarding.$draft;
  protected readonly $items = computed(() => toEnjoyItems(this.$draft().enjoy));
  protected readonly $note = computed(() => `${this.$draft().enjoy.length} picked`);
  protected readonly $steps = computed(() => this.$draft().steps);
  protected readonly $stepsNote = computed(
    () => `${formatNumber(this.$steps().target)} a day · +30 when you hit it`,
  );
  protected readonly $week = computed(() => planSummary(this.$draft().plan));

  /** Ticks or unticks an activity, and builds the suggested week again from the picks. */
  protected toggle(id: string): void {
    const enjoy = toggleEnjoy(this.$draft().enjoy, id);
    this.onboarding.update({ enjoy, plan: suggestWeek(enjoy) });
  }

  protected setSteps(on: boolean): void {
    this.onboarding.update({ steps: { ...this.$steps(), on } });
  }

  protected async next(): Promise<void> {
    await this.nav.navigateForward(stepHref('plan'));
  }
}
