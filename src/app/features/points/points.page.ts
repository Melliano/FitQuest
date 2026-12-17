import { Component, computed, inject, signal } from '@angular/core';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonToolbar } from '@ionic/angular';
import { backLink } from '@core/layout/back-link';
import { pointsBreakdown } from '@core/quest/breakdown';
import { QuestStore } from '@core/quest/quest.store';
import { Ledger } from '@shared/ui/ledger';
import { PageTitle } from '@shared/ui/page-title';
import { ShareBar } from '@shared/ui/share-bar';
import { toPointsVm } from './data/points.mappers';

/** Your points: how the balance adds up, from the points total on Today. */
@Component({
  selector: 'app-points-page',
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonBackButton,
    IonContent,
    PageTitle,
    Ledger,
    ShareBar,
  ],
  templateUrl: './points.page.html',
  styleUrl: './points.page.scss',
})
export class PointsPage {
  private readonly store = inject(QuestStore);

  protected readonly back = backLink();
  /** Weeks of days shown, newest first. */
  private readonly $weeks = signal(1);

  private readonly $breakdown = computed(() =>
    pointsBreakdown(this.store.$data(), this.store.$today()),
  );
  protected readonly $vm = computed(() =>
    toPointsVm(this.$breakdown(), this.store.$today(), this.$weeks()),
  );

  protected showEarlier(): void {
    this.$weeks.update((weeks) => weeks + 1);
  }
}
