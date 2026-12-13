import { Component, computed, inject } from '@angular/core';
import { IonButton, IonContent, IonHeader, NavController } from '@ionic/angular';
import { CheckList } from '@shared/ui/check-list';
import { StepHeader } from '@shared/ui/step-header';
import { OnboardingStore } from './data/onboarding.store';
import { ONBOARDING_STEPS, stepHref, togglePicked, toTreatItems } from './data/welcome.mappers';

/** Onboarding step 6: the treats to spend points on. Finish saves everything. */
@Component({
  selector: 'app-treats-page',
  imports: [IonHeader, IonContent, IonButton, CheckList, StepHeader],
  templateUrl: './treats.page.html',
  styleUrl: './step.page.scss',
})
export class TreatsPage {
  private readonly onboarding = inject(OnboardingStore);
  private readonly nav = inject(NavController);

  protected readonly total = ONBOARDING_STEPS.length;
  protected readonly back = stepHref('lifts');

  protected readonly $items = computed(() =>
    toTreatItems(this.onboarding.$treats(), this.onboarding.$draft().treatIds),
  );
  protected readonly $note = computed(
    () => `${this.$items().filter((i) => i.checked).length} kept`,
  );

  protected toggle(id: string): void {
    const picked = this.onboarding.$draft().treatIds;
    this.onboarding.update({ treatIds: togglePicked(picked, this.onboarding.$treats(), id) });
  }

  protected async finish(): Promise<void> {
    const saved = this.onboarding.finish();
    await this.nav.navigateRoot(saved ? '/today' : stepHref(''));
  }
}
