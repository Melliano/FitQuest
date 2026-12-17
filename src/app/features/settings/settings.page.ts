import { Component, computed, inject } from '@angular/core';
import { WhatsNewService } from '@core/whats-new/whats-new.service';
import { latestNote } from './data/whats-new.mappers';
import { RouterLink } from '@angular/router';
import {
  AlertController,
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonToolbar,
  NavController,
} from '@ionic/angular';
import type { FeedbackSettings, UnitSettings } from '@core/models/quest.models';
import { FeedbackService } from '@core/feedback/feedback.service';
import { ToastService } from '@core/error/toast.service';
import { BUILD_INFO } from '@core/platform/build-info';
import { DeviceInfoService } from '@core/platform/device-info.service';
import { FileShareService } from '@core/platform/file-share.service';
import { QuestStore } from '@core/quest/quest.store';
import { PageTitle } from '@shared/ui/page-title';
import { SegmentedSwitch } from '@shared/ui/segmented-switch';
import { SwitchRow } from '@shared/ui/switch-row';
import { assertNever } from '@shared/util/assert-never';
import {
  BODY_WEIGHT_UNITS,
  DISTANCE_UNITS,
  LIFT_UNITS,
  parseTheme,
  THEMES,
} from '@core/quest/setting-options';
import { toFeedbackLinks } from './data/feedback-links';
import { changeUnit, toSettingsVm } from './data/settings.mappers';
import { BackupCard } from './ui/backup-card';

/**
 * Settings: units, appearance, sounds, links to the goals and plan, backups, starting again, and
 * links for reporting a problem or suggesting an idea.
 */
@Component({
  selector: 'app-settings-page',
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonContent,
    RouterLink,
    PageTitle,
    SegmentedSwitch,
    SwitchRow,
    BackupCard,
  ],
  templateUrl: './settings.page.html',
  styleUrl: './settings.page.scss',
})
export class SettingsPage {
  private readonly store = inject(QuestStore);
  private readonly toasts = inject(ToastService);
  private readonly alerts = inject(AlertController);
  private readonly files = inject(FileShareService);
  private readonly feedback = inject(FeedbackService);
  private readonly nav = inject(NavController);
  private readonly whatsNew = inject(WhatsNewService);
  private readonly device = inject(DeviceInfoService).describe();

  protected readonly bodyWeightUnits = BODY_WEIGHT_UNITS;
  protected readonly liftUnits = LIFT_UNITS;
  protected readonly distanceUnits = DISTANCE_UNITS;
  protected readonly themes = THEMES;
  protected readonly $vm = computed(() => toSettingsVm(this.store.$data()));
  /** "Latest: Thu 17 Dec", under What's new. */
  protected readonly $latestNote = computed(() => latestNote(this.whatsNew.$all()));
  protected readonly build = BUILD_INFO;
  protected readonly $feedbackLinks = computed(() => {
    const { theme, units } = this.store.$data().settings;
    return toFeedbackLinks({ build: this.build, device: this.device, theme, units });
  });

  protected chooseUnit(kind: keyof UnitSettings, id: string): void {
    const units = this.store.$data().settings.units;
    const next = changeUnit(units, kind, id);
    if (next !== units) {
      this.store.changeSettings({ units: next });
    }
  }

  protected chooseTheme(id: string): void {
    const theme = parseTheme(id);
    if (theme) {
      this.store.changeSettings({ theme });
    }
  }

  /** Turning one on plays it, so you know what you've chosen. */
  protected chooseFeedback(kind: keyof FeedbackSettings, on: boolean): void {
    const feedback = this.store.$data().settings.feedback;
    if (feedback[kind] === on) {
      return;
    }
    this.store.changeSettings({ feedback: { ...feedback, [kind]: on } });
    if (on) {
      this.feedback.give(kind === 'sounds' ? 'earn' : 'tick');
    }
  }

  protected async backup(): Promise<void> {
    const { fileName, text } = this.store.exportBackup();
    const result = await this.files.saveTextFile(fileName, text);
    switch (result) {
      case 'shared':
      case 'downloaded':
        await this.toasts.show('Backup saved', 'success');
        return;
      case 'cancelled':
        return;
      default:
        assertNever(result);
    }
  }

  protected async startAgain(): Promise<void> {
    const alert = await this.alerts.create({
      header: 'Delete everything?',
      message:
        'Every logged day, weigh-in, lift, point and treat on this phone goes, and FitQuest starts ' +
        "again like a new install. This can't be undone, so back up first if you might want it.",
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        { text: 'Delete everything', role: 'destructive' },
      ],
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    if (role !== 'destructive') {
      return;
    }
    this.store.startAgain();
    await this.toasts.show('Everything deleted. Fresh start!', 'success');
    await this.nav.navigateRoot('/welcome');
  }

  protected async restore(file: File): Promise<void> {
    const alert = await this.alerts.create({
      header: 'Restore this backup?',
      message: 'It replaces everything on this phone with the backup.',
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        { text: 'Restore', role: 'destructive' },
      ],
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    if (role !== 'destructive') {
      return;
    }
    const text = await this.files.readTextFile(file);
    const result = this.store.importBackup(text);
    switch (result) {
      case 'imported':
        await this.toasts.show('Backup restored', 'success');
        return;
      case 'unreadable':
        await this.toasts.show("That file isn't a FitQuest backup.", 'warning');
        return;
      default:
        assertNever(result);
    }
  }
}
