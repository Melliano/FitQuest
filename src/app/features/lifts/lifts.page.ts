import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonToolbar } from '@ionic/angular';
import { backLink } from '@core/layout/back-link';
import { ClockService } from '@core/platform/clock.service';
import { QuestStore } from '@core/quest/quest.store';
import { PageTitle } from '@shared/ui/page-title';
import { SegmentedSwitch } from '@shared/ui/segmented-switch';
import type { SegmentOption } from '@shared/ui/segmented-switch.models';
import { parseLiftsFilter, toLiftsVm } from './data/lifts.mappers';
import type { LiftsFilter } from './data/lifts.models';
import { LiftRow } from './ui/lift-row';

const FILTERS: readonly (SegmentOption & { readonly id: LiftsFilter })[] = [
  { id: 'chest-triceps', label: 'Chest & tris' },
  { id: 'back-biceps', label: 'Back & bis' },
  { id: 'shoulders-legs', label: 'Shldrs & legs' },
  { id: 'all', label: 'All' },
];

/** My lifts: the person's own exercise list, with each one's best and trend. */
@Component({
  selector: 'app-lifts-page',
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonContent,
    RouterLink,
    PageTitle,
    SegmentedSwitch,
    LiftRow,
  ],
  templateUrl: './lifts.page.html',
  styleUrl: './lifts.page.scss',
})
export class LiftsPage {
  private readonly store = inject(QuestStore);
  private readonly clock = inject(ClockService);

  protected readonly back = backLink();

  /** `?session=` to open on one lifting session's exercises. */
  readonly session = input<string>();

  protected readonly filters = FILTERS;
  protected readonly $filter = linkedSignal(() => parseLiftsFilter(this.session()));
  protected readonly $vm = computed(() =>
    toLiftsVm(this.store.$data(), this.$filter(), this.store.$today()),
  );

  ionViewWillEnter(): void {
    this.clock.refresh();
  }

  protected choose(id: string): void {
    this.$filter.set(parseLiftsFilter(id));
  }
}
