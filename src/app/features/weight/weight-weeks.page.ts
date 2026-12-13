import { Component, computed, inject } from '@angular/core';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonToolbar } from '@ionic/angular';
import { backLink } from '@core/layout/back-link';
import { QuestStore } from '@core/quest/quest.store';
import { PageTitle } from '@shared/ui/page-title';
import { toWeightWeeksVm } from './data/weight-weeks.mappers';

/** Week by week: each week's average weight and change, next to that week's calories. */
@Component({
  selector: 'app-weight-weeks-page',
  imports: [IonHeader, IonToolbar, IonButtons, IonBackButton, IonContent, PageTitle],
  templateUrl: './weight-weeks.page.html',
  styleUrl: './weight-weeks.page.scss',
})
export class WeightWeeksPage {
  private readonly store = inject(QuestStore);

  protected readonly back = backLink();

  protected readonly $vm = computed(() => toWeightWeeksVm(this.store.$data(), this.store.$today()));
}
