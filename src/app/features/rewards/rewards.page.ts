import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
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
  IonIcon,
  IonInput,
  IonItem,
  IonItemOption,
  IonItemOptions,
  IonItemSliding,
  IonList,
  IonModal,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addOutline, trashOutline } from 'ionicons/icons';
import { backLink } from '@core/layout/back-link';
import type { EntryId } from '@core/models/quest.models';
import { ToastService } from '@core/error/toast.service';
import { QuestStore } from '@core/quest/quest.store';
import { PageTitle } from '@shared/ui/page-title';
import { assertNever } from '@shared/util/assert-never';
import { formatNumber } from '@shared/util/format';
import { toCostHint, toRewardsVm } from './data/rewards.mappers';
import { TreatRow } from './ui/treat-row';

/** Wrapped so the validator isn't passed around as an unbound method. */
const required: ValidatorFn = (control) => Validators.required(control);

/** The treat sheet: closed, adding a new treat, or editing one. */
type Sheet = { readonly mode: 'new' } | { readonly mode: 'edit'; readonly id: EntryId };

/** Rewards: treats you set yourself, bought with the points you earn. */
@Component({
  selector: 'app-rewards-page',
  imports: [
    IonBackButton,
    IonHeader,
    IonContent,
    IonIcon,
    IonInput,
    IonButton,
    IonButtons,
    IonList,
    IonItem,
    IonItemSliding,
    IonItemOptions,
    IonItemOption,
    IonModal,
    IonToolbar,
    IonTitle,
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

  protected readonly icons = { add: addOutline, delete: trashOutline } as const;

  protected readonly $vm = computed(() =>
    toRewardsVm(this.store.$data(), this.store.$summary().balance),
  );

  protected readonly form = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [required] }),
    cost: new FormControl<number | null>(null, [required, Validators.min(1)]),
  });

  private readonly $sheetState = signal<Sheet | undefined>(undefined);
  protected readonly $sheet = this.$sheetState.asReadonly();
  protected readonly $isEditing = computed(() => this.$sheetState()?.mode === 'edit');
  protected readonly $sheetTitle = computed(() => (this.$isEditing() ? 'Edit treat' : 'New treat'));

  private readonly $cost = toSignal(this.form.controls.cost.valueChanges, { initialValue: null });
  protected readonly $costHint = computed(() => toCostHint(this.$cost()));

  protected openNew(): void {
    this.form.reset();
    this.$sheetState.set({ mode: 'new' });
  }

  protected openEdit(treatId: string): void {
    const treat = this.store.$data().treats.find((t) => t.id === treatId);
    if (!treat) {
      return;
    }
    this.form.reset({ title: treat.title, cost: treat.cost });
    this.$sheetState.set({ mode: 'edit', id: treat.id });
  }

  protected closeSheet(): void {
    this.$sheetState.set(undefined);
  }

  protected async save(): Promise<void> {
    const sheet = this.$sheetState();
    const { title, cost } = this.form.getRawValue();
    if (sheet === undefined) {
      return;
    }
    if (this.form.invalid || cost === null || title.trim() === '') {
      this.form.markAllAsTouched();
      return;
    }
    const draft = { title: title.trim(), cost: Math.round(cost) };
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
