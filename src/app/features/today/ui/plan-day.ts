import { Component, input, output, signal } from '@angular/core';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { add, closeOutline, remove } from 'ionicons/icons';
import { ActivityGrid } from '@shared/ui/activity-grid';
import type { ActivityGroupVm } from '@shared/ui/activity-sheet.models';
import { AddItem } from '@shared/ui/add-item';
import type { AddedItem } from '@shared/ui/add-item.models';
import type { SegmentOption } from '@shared/ui/segmented-switch.models';
import type { Weekday } from '@shared/models/iso-date.models';
import type { PlanAmountStep, PlanDayVm } from './plan-day.models';

/**
 * The sheet for one day of the week plan: its sessions, each with its minutes or distance to
 * step, "Add a session" from every activity (or one of your own), rest, or swap with another day.
 * Nothing is kept until Save.
 *
 *   <app-plan-day [day]="day" [groups]="groups" [ownMinutes]="minutes" (step)="…" (remove)="…"
 *                 (add)="…" (create)="…" (rest)="…" (swapWith)="…" (save)="…" (dismiss)="…" />
 */
@Component({
  selector: 'app-plan-day',
  // Ionic lays out a modal's header and content only inside an .ion-page element.
  host: { class: 'ion-page' },
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonButton,
    IonTitle,
    IonContent,
    IonIcon,
    ActivityGrid,
    AddItem,
  ],
  templateUrl: './plan-day.html',
  styleUrl: './plan-day.scss',
})
export class PlanDaySheet {
  readonly day = input.required<PlanDayVm>();
  readonly groups = input.required<readonly ActivityGroupVm[]>();
  /** How long an activity of one's own can take: "30 min". */
  readonly ownMinutes = input.required<readonly SegmentOption[]>();

  readonly step = output<PlanAmountStep>();
  readonly remove = output<number>();
  /** The id of an activity to add to the day. */
  readonly add = output<string>();
  /** A new activity of one's own: its name, and its minutes as the choice. */
  readonly create = output<AddedItem>();
  readonly rest = output();
  readonly swapWith = output<Weekday>();
  readonly save = output();
  readonly dismiss = output();

  protected readonly icons = { longer: add, shorter: remove, remove: closeOutline } as const;

  /** The activity list is open to add a session. */
  private readonly $addingState = signal(false);
  protected readonly $adding = this.$addingState.asReadonly();

  protected startAdding(): void {
    this.$addingState.set(true);
  }

  protected stopAdding(): void {
    this.$addingState.set(false);
  }

  protected pick(id: string): void {
    this.$addingState.set(false);
    this.add.emit(id);
  }

  protected created(item: AddedItem): void {
    this.$addingState.set(false);
    this.create.emit(item);
  }
}
