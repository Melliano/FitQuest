import { Component, computed, inject } from '@angular/core';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonToolbar } from '@ionic/angular';
import { backLink } from '@core/layout/back-link';
import { WhatsNewService } from '@core/whats-new/whats-new.service';
import { PageTitle } from '@shared/ui/page-title';
import { WhatsNewList } from '@shared/ui/whats-new-list';
import { toWhatsNewDays } from './data/whats-new.mappers';

/** Settings › What's new: every note, grouped by the day it shipped. */
@Component({
  selector: 'app-whats-new-page',
  imports: [IonHeader, IonToolbar, IonButtons, IonBackButton, IonContent, PageTitle, WhatsNewList],
  templateUrl: './whats-new.page.html',
  styleUrl: './whats-new.page.scss',
})
export class WhatsNewPage {
  private readonly whatsNew = inject(WhatsNewService);

  protected readonly back = backLink();
  protected readonly $days = computed(() => toWhatsNewDays(this.whatsNew.$all()));
}
