import { Component, computed, input, output, signal } from '@angular/core';
import { IonButton, IonInput } from '@ionic/angular';
import { ChipGroup } from './chip-group';
import type { AddedItem } from './add-item.models';
import type { SegmentOption } from './segmented-switch.models';

/**
 * A "+ Add your own" link that opens a name field and a row of choices, such as a new exercise and
 * its equipment. Add emits the name and choice, then it closes again. It only keeps what's typed
 * so far; the container decides what to add.
 *
 *   <app-add-item label="Add your own" nameLabel="Exercise name" choiceLabel="Equipment"
 *     [choices]="equipment" (added)="add($event)" />
 */
@Component({
  selector: 'app-add-item',
  imports: [IonButton, IonInput, ChipGroup],
  templateUrl: './add-item.html',
  styleUrl: './add-item.scss',
})
export class AddItem {
  readonly label = input.required<string>();
  readonly nameLabel = input.required<string>();
  readonly choiceLabel = input.required<string>();
  /** The first is picked to start with. */
  readonly choices = input.required<readonly SegmentOption[]>();

  readonly added = output<AddedItem>();

  private readonly $openState = signal(false);
  private readonly $nameState = signal('');
  private readonly $pickedState = signal<string | undefined>(undefined);

  protected readonly $open = this.$openState.asReadonly();
  protected readonly $name = this.$nameState.asReadonly();
  protected readonly $choice = computed(() => this.$pickedState() ?? this.choices()[0]?.id ?? '');
  protected readonly $canAdd = computed(() => this.$nameState().trim() !== '');

  protected open(): void {
    this.$openState.set(true);
  }

  protected close(): void {
    this.$openState.set(false);
    this.$nameState.set('');
    this.$pickedState.set(undefined);
  }

  protected type(value: string | null | undefined): void {
    this.$nameState.set(value ?? '');
  }

  protected pick(id: string): void {
    this.$pickedState.set(id);
  }

  protected submit(event: Event): void {
    event.preventDefault();
    this.add();
  }

  protected add(): void {
    if (this.$canAdd()) {
      this.added.emit({ name: this.$nameState().trim(), choice: this.$choice() });
      this.close();
    }
  }
}
