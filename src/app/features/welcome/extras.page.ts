import { Component, computed, inject } from '@angular/core';
import { IonButton, IonContent, IonHeader, NavController } from '@ionic/angular';
import type { ReminderSettings } from '@core/models/quest.models';
import {
  DISTANCE_UNITS,
  LIFT_UNITS,
  parseDistanceUnit,
  parseLiftUnit,
  parseTheme,
  THEMES,
} from '@core/quest/setting-options';
import { ReminderRow } from '@shared/ui/reminder-row';
import { SegmentedSwitch } from '@shared/ui/segmented-switch';
import { StepHeader } from '@shared/ui/step-header';
import { OnboardingStore } from './data/onboarding.store';
import { retimeReminder, switchReminder, toReminderRows } from './data/extras.mappers';
import { ONBOARDING_STEPS, stepHref } from './data/welcome.mappers';

/** Onboarding step 7: lift and distance units, light or dark, and reminder times. */
@Component({
  selector: 'app-extras-page',
  imports: [IonHeader, IonContent, IonButton, ReminderRow, SegmentedSwitch, StepHeader],
  templateUrl: './extras.page.html',
  styleUrl: './step.page.scss',
})
export class ExtrasPage {
  private readonly onboarding = inject(OnboardingStore);
  private readonly nav = inject(NavController);

  protected readonly total = ONBOARDING_STEPS.length;
  protected readonly back = stepHref('treats');
  protected readonly liftUnits = LIFT_UNITS;
  protected readonly distanceUnits = DISTANCE_UNITS;
  protected readonly themes = THEMES;

  protected readonly $draft = this.onboarding.$draft;
  protected readonly $reminders = computed(() => toReminderRows(this.$draft().reminders));

  protected chooseLiftUnit(id: string): void {
    const liftUnit = parseLiftUnit(id);
    if (liftUnit) {
      this.onboarding.update({ liftUnit });
    }
  }

  protected chooseDistanceUnit(id: string): void {
    const distanceUnit = parseDistanceUnit(id);
    if (distanceUnit) {
      this.onboarding.update({ distanceUnit });
    }
  }

  protected chooseTheme(id: string): void {
    const theme = parseTheme(id);
    if (theme) {
      this.onboarding.update({ theme });
    }
  }

  protected switchReminder(kind: keyof ReminderSettings, on: boolean): void {
    this.onboarding.update({ reminders: switchReminder(this.$draft().reminders, kind, on) });
  }

  protected retime(kind: keyof ReminderSettings, time: string): void {
    this.onboarding.update({ reminders: retimeReminder(this.$draft().reminders, kind, time) });
  }

  protected async finish(): Promise<void> {
    const saved = this.onboarding.finish();
    await this.nav.navigateRoot(saved ? '/today' : stepHref(''));
  }
}
