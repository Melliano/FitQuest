import { Component, computed, inject } from '@angular/core';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonToolbar,
  NavController,
} from '@ionic/angular';
import { ValueList } from '@shared/ui/value-list';
import { OnboardingStore } from './data/onboarding.store';
import { toReadyRows } from './data/ready.mappers';
import { ONBOARDING_STEPS, stepHref } from './data/welcome.mappers';

/** All set: a summary of every answer. A row goes back to its step; the button saves it all. */
@Component({
  selector: 'app-ready-page',
  imports: [IonHeader, IonToolbar, IonButtons, IonBackButton, IonContent, IonButton, ValueList],
  templateUrl: './ready.page.html',
  styleUrl: './step.page.scss',
})
export class ReadyPage {
  private readonly onboarding = inject(OnboardingStore);
  private readonly nav = inject(NavController);

  protected readonly back = stepHref('extras');

  protected readonly $rows = computed(() =>
    toReadyRows(this.onboarding.$draft(), this.onboarding.$exercises(), this.onboarding.$treats()),
  );

  protected async change(id: string): Promise<void> {
    const step = ONBOARDING_STEPS.find((s) => s === id);
    if (step !== undefined) {
      await this.nav.navigateBack(stepHref(step));
    }
  }

  protected async start(): Promise<void> {
    const saved = this.onboarding.finish();
    await this.nav.navigateRoot(saved ? '/today' : stepHref(''));
  }
}
