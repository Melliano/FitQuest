import {
  Component,
  inject,
  InjectionToken,
  signal,
  type OnDestroy,
  type OnInit,
} from '@angular/core';
import { Router } from '@angular/router';
import { IonIcon, IonLabel, IonModal, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular';
import type { WhatsNewNote } from '@core/models/whats-new.models';
import { WhatsNewService } from '@core/whats-new/whats-new.service';
import { WhatsNewSheet } from '@shared/ui/whats-new-sheet';
import {
  addCircleOutline,
  flagOutline,
  flameOutline,
  giftOutline,
  homeOutline,
} from 'ionicons/icons';

/** How long after start-up the What's new sheet waits, so it doesn't land mid-transition. */
export const WHATS_NEW_DELAY_MS = new InjectionToken<number>('WHATS_NEW_DELAY_MS', {
  providedIn: 'root',
  factory: () => 600,
});

/**
 * The app shell: Today, Calories, Log, Goals and Rewards. Each tab is lazy-loaded (app.routes.ts).
 * It only shows once the app is set up, so it's also where "What's new" opens after an update.
 */
@Component({
  selector: 'app-tabs',
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel, IonModal, WhatsNewSheet],
  templateUrl: './tabs.page.html',
})
export class TabsPage implements OnInit, OnDestroy {
  private readonly whatsNew = inject(WhatsNewService);
  private readonly router = inject(Router);
  private readonly whatsNewDelay = inject(WHATS_NEW_DELAY_MS);

  protected readonly tabs = [
    { tab: 'today', label: 'Today', icon: homeOutline },
    { tab: 'calories', label: 'Calories', icon: flameOutline },
    { tab: 'log', label: 'Log', icon: addCircleOutline },
    { tab: 'goals', label: 'Goals', icon: flagOutline },
    { tab: 'rewards', label: 'Rewards', icon: giftOutline },
  ] as const;

  /** True while a tab switch fades the new tab in (src/theme/motion.scss). */
  protected readonly $switching = signal(false);

  /** The notes on the What's new sheet while it's open. */
  protected readonly $whatsNew = signal<readonly WhatsNewNote[] | undefined>(undefined);
  /** Where "Show me" goes once the sheet has finished closing. */
  private showAfterClose: string | undefined;
  private whatsNewTimer: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    this.whatsNewTimer = setTimeout(() => {
      const unseen = this.whatsNew.$unseen();
      if (unseen.length > 0) {
        this.$whatsNew.set(unseen);
      }
    }, this.whatsNewDelay);
  }

  ngOnDestroy(): void {
    clearTimeout(this.whatsNewTimer);
  }

  protected showMe(link: string): void {
    this.showAfterClose = link;
    this.$whatsNew.set(undefined);
  }

  protected closeWhatsNew(): void {
    this.$whatsNew.set(undefined);
  }

  /** However the sheet closed (Got it, Show me or a swipe), its notes have been seen. */
  protected async whatsNewClosed(): Promise<void> {
    this.$whatsNew.set(undefined);
    const link = this.showAfterClose;
    this.showAfterClose = undefined;
    await this.whatsNew.markAllSeen();
    if (link !== undefined) {
      // Only now: going there while the sheet was still closing left it stuck over the screen.
      await this.router.navigateByUrl(link);
    }
  }

  protected startTabFade(): void {
    this.$switching.set(true);
  }

  protected endTabFade(event: AnimationEvent): void {
    if (event.animationName === 'tab-enter') {
      this.$switching.set(false);
    }
  }
}
