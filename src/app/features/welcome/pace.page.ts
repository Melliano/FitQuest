import { Component, computed, inject } from '@angular/core';
import { IonButton, IonContent, IonHeader, IonInput, NavController } from '@ionic/angular';
import { ClockService } from '@core/platform/clock.service';
import { PACES, paceOptions } from '@core/quest/pace';
import { SegmentedSwitch } from '@shared/ui/segmented-switch';
import { StepHeader } from '@shared/ui/step-header';
import { OnboardingStore } from './data/onboarding.store';
import { AIMS, dateAim, ONBOARDING_STEPS, stepHref, toPacePlanVm } from './data/welcome.mappers';

/** Onboarding step 2: lose weight at a pace, or by a date. Skip keeps 0.5 kg a week. */
@Component({
  selector: 'app-pace-page',
  imports: [IonHeader, IonContent, IonInput, IonButton, SegmentedSwitch, StepHeader],
  templateUrl: './pace.page.html',
  styleUrl: './step.page.scss',
})
export class PacePage {
  private readonly onboarding = inject(OnboardingStore);
  private readonly clock = inject(ClockService);
  private readonly nav = inject(NavController);

  protected readonly total = ONBOARDING_STEPS.length;
  protected readonly back = stepHref('');
  protected readonly aims = AIMS;

  private readonly $aim = computed(() => this.onboarding.$draft().weightGoalAim);
  protected readonly $by = computed(() => this.$aim().by);
  protected readonly $date = computed(() => {
    const aim = this.$aim();
    return aim.by === 'date' ? aim.date : undefined;
  });
  protected readonly $pace = computed(() => {
    const aim = this.$aim();
    return aim.by === 'pace' ? String(aim.kgPerWeek) : '';
  });
  protected readonly $paces = computed(() => paceOptions(this.onboarding.$draft().bodyWeightUnit));
  protected readonly $plan = computed(() =>
    toPacePlanVm(this.onboarding.$draft(), this.clock.$today()),
  );

  protected chooseAim(id: string): void {
    if (id === 'date') {
      this.onboarding.update({ weightGoalAim: dateAim('', this.clock.$today()) });
    } else if (id === 'pace') {
      this.choosePace(String(PACES[1]?.kgPerWeek));
    }
  }

  protected choosePace(id: string): void {
    const pace = PACES.find((p) => String(p.kgPerWeek) === id);
    if (pace) {
      this.onboarding.update({ weightGoalAim: { by: 'pace', kgPerWeek: pace.kgPerWeek } });
    }
  }

  protected chooseDate(value: string | string[] | null | undefined): void {
    if (typeof value === 'string') {
      this.onboarding.update({ weightGoalAim: dateAim(value, this.clock.$today()) });
    }
  }

  protected async next(): Promise<void> {
    await this.nav.navigateForward(stepHref('calories'));
  }
}
