import { Component, computed, inject } from '@angular/core';
import {
  type ValidatorFn,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { AlertController, IonButton, IonContent, IonHeader, IonInput } from '@ionic/angular';
import { ToastService } from '@core/error/toast.service';
import { FileShareService } from '@core/platform/file-share.service';
import { QuestStore } from '@core/quest/quest.store';
import { PageTitle } from '@shared/ui/page-title';
import { assertNever } from '@shared/util/assert-never';
import { formatNumber } from '@shared/util/format';
import { toRewardsVm } from './data/rewards.mappers';
import { BackupCard } from './ui/backup-card';
import { TreatRow } from './ui/treat-row';

/** Wrapped so the validator isn't passed around as an unbound method. */
const required: ValidatorFn = (control) => Validators.required(control);

/** Rewards: treats you set yourself, bought with the points you earn. */
@Component({
  selector: 'app-rewards-page',
  imports: [
    IonHeader,
    IonContent,
    IonInput,
    IonButton,
    ReactiveFormsModule,
    PageTitle,
    TreatRow,
    BackupCard,
  ],
  templateUrl: './rewards.page.html',
  styleUrl: './rewards.page.scss',
})
export class RewardsPage {
  private readonly store = inject(QuestStore);
  private readonly toasts = inject(ToastService);
  private readonly alerts = inject(AlertController);
  private readonly files = inject(FileShareService);

  protected readonly $vm = computed(() =>
    toRewardsVm(this.store.$data(), this.store.$summary().balance),
  );

  protected readonly newTreat = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [required] }),
    cost: new FormControl<number | null>(null, [required, Validators.min(1)]),
  });

  protected async redeem(treatId: string): Promise<void> {
    const treat = this.store.$data().treats.find((t) => t.id === treatId);
    if (!treat) {
      return;
    }
    const alert = await this.alerts.create({
      header: `Cash in ${treat.title}?`,
      message: `This spends ${formatNumber(treat.cost)} points.`,
      buttons: [
        { text: 'Not yet', role: 'cancel' },
        { text: 'Cash in', role: 'confirm' },
      ],
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    if (role !== 'confirm') {
      return;
    }
    const result = this.store.redeem(treat.id);
    switch (result.status) {
      case 'redeemed':
        await this.toasts.show(`Enjoy your ${treat.title.toLowerCase()}!`, 'success');
        return;
      case 'not-enough-points':
        await this.toasts.show(`You need ${formatNumber(result.needed)} more points.`, 'warning');
        return;
      case 'not-found':
        await this.toasts.show('That treat has gone. Pick another.', 'warning');
        return;
      default:
        assertNever(result);
    }
  }

  protected async addTreat(): Promise<void> {
    const { title, cost } = this.newTreat.getRawValue();
    if (this.newTreat.invalid || cost === null || title.trim() === '') {
      this.newTreat.markAllAsTouched();
      return;
    }
    this.store.addTreat(title.trim(), Math.round(cost));
    this.newTreat.reset();
    await this.toasts.show('Treat added', 'success');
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
