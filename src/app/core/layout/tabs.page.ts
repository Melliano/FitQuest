import { Component, signal } from '@angular/core';
import { IonIcon, IonLabel, IonTabBar, IonTabButton, IonTabs } from '@ionic/angular';
import {
  addCircleOutline,
  flagOutline,
  flameOutline,
  giftOutline,
  homeOutline,
} from 'ionicons/icons';

/** The app shell: Today, Calories, Log, Goals and Rewards. Each tab is lazy-loaded (app.routes.ts). */
@Component({
  selector: 'app-tabs',
  imports: [IonTabs, IonTabBar, IonTabButton, IonIcon, IonLabel],
  templateUrl: './tabs.page.html',
})
export class TabsPage {
  protected readonly tabs = [
    { tab: 'today', label: 'Today', icon: homeOutline },
    { tab: 'calories', label: 'Calories', icon: flameOutline },
    { tab: 'log', label: 'Log', icon: addCircleOutline },
    { tab: 'goals', label: 'Goals', icon: flagOutline },
    { tab: 'rewards', label: 'Rewards', icon: giftOutline },
  ] as const;

  /** True while a tab switch fades the new tab in (src/theme/motion.scss). */
  protected readonly $switching = signal(false);

  protected startTabFade(): void {
    this.$switching.set(true);
  }

  protected endTabFade(event: AnimationEvent): void {
    if (event.animationName === 'tab-enter') {
      this.$switching.set(false);
    }
  }
}
