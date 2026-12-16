import { Component, computed, inject } from '@angular/core';
import { IonButton, IonContent, IonHeader, NavController } from '@ionic/angular';
import type { LiftSession } from '@core/models/quest.models';
import { EQUIPMENT, parseEquipment } from '@core/quest/setting-options';
import { AddItem } from '@shared/ui/add-item';
import type { AddedItem } from '@shared/ui/add-item.models';
import { CheckList } from '@shared/ui/check-list';
import { StepHeader } from '@shared/ui/step-header';
import { OnboardingStore } from './data/onboarding.store';
import { toLiftGroups } from './data/plan.mappers';
import { ONBOARDING_STEPS, stepHref, togglePicked } from './data/welcome.mappers';

/** Onboarding step 6 (only with lift days): the exercises for each lift day in the plan, from a list or added. */
@Component({
  selector: 'app-lifts-page',
  imports: [IonHeader, IonContent, IonButton, AddItem, CheckList, StepHeader],
  templateUrl: './lifts.page.html',
  styleUrl: './step.page.scss',
})
export class LiftsPage {
  private readonly onboarding = inject(OnboardingStore);
  private readonly nav = inject(NavController);

  protected readonly total = ONBOARDING_STEPS.length;
  protected readonly back = stepHref('plan');
  protected readonly equipment = EQUIPMENT;

  protected readonly $groups = computed(() => {
    const draft = this.onboarding.$draft();
    return toLiftGroups(draft.plan, this.onboarding.$exercises(), draft.exerciseIds);
  });

  protected toggle(id: string): void {
    const picked = this.onboarding.$draft().exerciseIds;
    this.onboarding.update({
      exerciseIds: togglePicked(picked, this.onboarding.$exercises(), id),
    });
  }

  protected add(session: LiftSession, item: AddedItem): void {
    this.onboarding.addExercise(item.name, session, parseEquipment(item.choice) ?? 'barbell');
  }

  protected async next(): Promise<void> {
    await this.nav.navigateForward(stepHref('treats'));
  }
}
