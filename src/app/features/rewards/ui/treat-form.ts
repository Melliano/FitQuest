import { Component, computed, effect, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  type ValidatorFn,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { trashOutline } from 'ionicons/icons';
import { toCostHint } from '../data/rewards.mappers';
import type { TreatFormValue } from './treat-form.models';

/** Wrapped so the validator isn't passed around as an unbound method. */
const required: ValidatorFn = (control) => Validators.required(control);

/**
 * The New / Edit treat sheet: a name, a price, a hint at how long the price takes to earn, and
 * Delete when editing. It checks the form itself and only emits a valid value.
 *
 *   <app-treat-form [treat]="treat" (save)="…" (dismiss)="…" (remove)="…" />
 */
@Component({
  selector: 'app-treat-form',
  // Ionic lays out a modal's header and content only inside an .ion-page element.
  host: { class: 'ion-page' },
  imports: [
    ReactiveFormsModule,
    IonHeader,
    IonToolbar,
    IonButtons,
    IonButton,
    IonTitle,
    IonContent,
    IonInput,
    IonIcon,
  ],
  templateUrl: './treat-form.html',
  styleUrl: './treat-form.scss',
})
export class TreatForm {
  /** The treat being edited, or undefined for a new one. */
  readonly treat = input<TreatFormValue | undefined>(undefined);

  readonly save = output<TreatFormValue>();
  readonly dismiss = output();
  readonly remove = output();

  protected readonly icons = { delete: trashOutline } as const;

  protected readonly form = new FormGroup({
    title: new FormControl('', { nonNullable: true, validators: [required] }),
    cost: new FormControl<number | null>(null, [required, Validators.min(1)]),
  });

  private readonly $cost = toSignal(this.form.controls.cost.valueChanges, { initialValue: null });
  protected readonly $isEditing = computed(() => this.treat() !== undefined);
  protected readonly $title = computed(() => (this.$isEditing() ? 'Edit treat' : 'New treat'));
  protected readonly $costHint = computed(() => toCostHint(this.$cost()));

  /** Fills the form from the treat being edited each time the sheet opens on one. */
  private readonly fill = effect(() => {
    const treat = this.treat();
    this.form.reset(treat ? { title: treat.title, cost: treat.cost } : undefined);
  });

  protected submit(): void {
    const { title, cost } = this.form.getRawValue();
    if (this.form.invalid || cost === null || title.trim() === '') {
      this.form.markAllAsTouched();
      return;
    }
    this.save.emit({ title: title.trim(), cost: Math.round(cost) });
  }
}
