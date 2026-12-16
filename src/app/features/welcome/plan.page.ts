import { Component, computed, inject } from '@angular/core';
import { IonButton, IonContent, IonHeader, NavController } from '@ionic/angular';
import { ChipGroup } from '@shared/ui/chip-group';
import { StepHeader } from '@shared/ui/step-header';
import { ValueList } from '@shared/ui/value-list';
import { enjoyLoop, hasLifts } from './data/enjoy.mappers';
import { OnboardingStore } from './data/onboarding.store';
import {
  cycleDay,
  PLAN_PRESETS,
  planSummary,
  presetOf,
  presetPlan,
  toPlanRows,
} from './data/plan.mappers';
import { ONBOARDING_STEPS, stepHref } from './data/welcome.mappers';

/** Onboarding step 5: what each day of the week asks for. Starts from a preset. */
@Component({
  selector: 'app-plan-page',
  imports: [IonHeader, IonContent, IonButton, ChipGroup, StepHeader, ValueList],
  templateUrl: './plan.page.html',
  styleUrl: './step.page.scss',
})
export class PlanPage {
  private readonly onboarding = inject(OnboardingStore);
  private readonly nav = inject(NavController);

  protected readonly total = ONBOARDING_STEPS.length;
  protected readonly back = stepHref('enjoy');
  protected readonly presets = PLAN_PRESETS;

  private readonly $plan = computed(() => this.onboarding.$draft().plan);
  protected readonly $preset = computed(() => presetOf(this.$plan()));
  protected readonly $rows = computed(() => toPlanRows(this.$plan()));
  protected readonly $summary = computed(() => planSummary(this.$plan()));

  protected choosePreset(id: string): void {
    const plan = presetPlan(id);
    if (plan) {
      this.onboarding.update({ plan });
    }
  }

  protected changeDay(id: string): void {
    const draft = this.onboarding.$draft();
    this.onboarding.update({ plan: cycleDay(draft.plan, id, enjoyLoop(draft.enjoy)) });
  }

  protected async next(): Promise<void> {
    // No lift days, no exercises to pick for them.
    await this.nav.navigateForward(stepHref(hasLifts(this.$plan()) ? 'lifts' : 'treats'));
  }
}
