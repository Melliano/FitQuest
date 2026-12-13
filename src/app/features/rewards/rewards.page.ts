import { Component, computed, inject, signal } from '@angular/core';
import {
  AlertController,
  IonBackButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonList,
  IonModal,
  IonToolbar,
} from '@ionic/angular';
import { addOutline } from 'ionicons/icons';
import { backLink } from '@core/layout/back-link';
import type { EntryId } from '@core/models/quest.models';
import { ToastService } from '@core/error/toast.service';
import { FeedbackService } from '@core/feedback/feedback.service';
import { Confetti } from '@shared/ui/confetti';
import { PointsCounter } from '@shared/ui/points-counter';
import { QuestStore } from '@core/quest/quest.store';
import { PageTitle } from '@shared/ui/page-title';
import { assertNever } from '@shared/util/assert-never';
import { formatNumber } from '@shared/util/format';
import { toRewardsVm } from './data/rewards.mappers';
import { TreatForm } from './ui/treat-form';
import type { TreatFormValue } from './ui/treat-form.models';
import { TreatRow } from './ui/treat-row';

/** The treat sheet: closed, adding a new treat, or editing one. */
type Sheet = { readonly mode: 'new' } | { readonly mode: 'edit'; readonly id: EntryId };

/** Rewards: treats you set yourself, bought with the points you earn. */
@Component({
  selector: 'app-rewards-page',
  imports: [
    IonBackButton,
    IonButtons,
    IonToolbar,
    IonHeader,
    IonContent,
    IonIcon,
    IonList,
    IonItem,
    IonItemSliding,
    IonItemOptions,
    IonItemOption,
    IonModal,
    PageTitle,
    TreatRow,
    TreatForm,
    PointsCounter,
    Confetti,
  ],
  templateUrl: './rewards.page.html',
  styleUrl: './rewards.page.scss',
})
export class RewardsPage {
  private readonly store = inject(QuestStore);
  private readonly toasts = inject(ToastService);
  private readonly alerts = inject(AlertController);
  private readonly feedback = inject(FeedbackService);

  /** Set when opened from another screen (Today, Settings); undefined at the top of the tab. */
  protected readonly back = backLink();

  protected readonly icons = { add: addOutline } as const;

  protected readonly $vm = computed(() =>
    toRewardsVm(this.store.$data(), this.store.$summary().balance),
  );

  private readonly $sheetState = signal<Sheet | undefined>(undefined);
  /** Goes up with each treat cashed in, which fires the confetti. */
  protected readonly $treatsCashed = signal(0);
  protected readonly $sheet = this.$sheetState.asReadonly();
  /** The treat open in the sheet, or undefined when adding a new one. */
  protected readonly $editing = computed(() => {
    const sheet = this.$sheetState();
    return sheet?.mode === 'edit'
      ? this.store.$data().treats.find((t) => t.id === sheet.id)
      : undefined;
  });

  protected openNew(): void {
    this.$sheetState.set({ mode: 'new' });
  }

  protected openEdit(treatId: string): void {
    const treat = this.store.$data().treats.find((t) => t.id === treatId);
    if (!treat) {
      return;
    }
    this.$sheetState.set({ mode: 'edit', id: treat.id });
  }

  protected closeSheet(): void {
    this.$sheetState.set(undefined);
  }

  protected async save(draft: TreatFormValue): Promise<void> {
    const sheet = this.$sheetState();
    if (sheet === undefined) {
      return;
    }
    this.closeSheet();
    switch (sheet.mode) {
      case 'new':
        this.store.addTreat(draft.title, draft.cost);
        await this.toasts.show('Treat added', 'success');
        return;
      case 'edit':
        this.store.updateTreat(sheet.id, draft);
        await this.toasts.show('Treat saved', 'success');
        return;
      default:
        assertNever(sheet);
    }
  }

  protected async deleteFromSheet(): Promise<void> {
    const sheet = this.$sheetState();
    this.closeSheet();
    if (sheet?.mode === 'edit') {
      await this.remove(sheet.id);
    }
  }

  /** Deletes straight away; the toast offers Undo instead of asking first. */
  protected async remove(treatId: string): Promise<void> {
    const treat = this.store.$data().treats.find((t) => t.id === treatId);
    if (!treat) {
      return;
    }
    this.store.removeTreat(treat.id);
    if ((await this.toasts.showUndo(`${treat.title} deleted`)) === 'undo') {
      this.store.restoreTreat(treat);
    }
  }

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
        this.$treatsCashed.update((n) => n + 1);
        this.feedback.give('celebrate');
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
}
