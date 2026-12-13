import { Component, computed, inject } from '@angular/core';
import {
  type ValidatorFn,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  AlertController,
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonToolbar,
} from '@ionic/angular';
import { backLink } from '@core/layout/back-link';
import { ToastService } from '@core/error/toast.service';
import { QuestStore } from '@core/quest/quest.store';
import { PageTitle } from '@shared/ui/page-title';
import { assertNever } from '@shared/util/assert-never';
import { formatNumber } from '@shared/util/format';
import { toRewardsVm } from './data/rewards.mappers';
import { TreatRow } from './ui/treat-row';

/** Wrapped so the validator isn't passed around as an unbound method. */
const required: ValidatorFn = (control) => Validators.required(control);

/** Rewards: treats you set yourself, bought with the points you earn. */
@Component({
  selector: 'app-rewards-page',
  imports: [
    IonBackButton,
    IonButtons,
    IonToolbar,
    IonHeader,
    IonContent,
    IonInput,
    IonButton,
    ReactiveFormsModule,
    PageTitle,
    TreatRow,
  ],
  templateUrl: './rewards.page.html',
  styleUrl: './rewards.page.scss',
})
export class RewardsPage {
  private readonly store = inject(QuestStore);
  private readonly toasts = inject(ToastService);
  private readonly alerts = inject(AlertController);

  /** Set when opened from another screen (Today, Settings); undefined at the top of the tab. */
  protected readonly back = backLink();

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
}
