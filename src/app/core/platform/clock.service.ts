import { Injectable, signal } from '@angular/core';
import { toIsoDate } from '@shared/util/dates';

/** Today's date, and fresh ids. Wrapped so tests control time and randomness (testing guide §9). */
@Injectable({ providedIn: 'root' })
export class ClockService {
  private readonly $todayState = signal(toIsoDate(new Date()));
  readonly $today = this.$todayState.asReadonly();

  /** Call when the app comes back to the front, so a new day starts at midnight. */
  refresh(): void {
    this.$todayState.set(toIsoDate(new Date()));
  }

  /** Moves to the new day when the app returns to the front after midnight. Called once at start-up. */
  watchForNewDay(): void {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        this.refresh();
      }
    });
  }

  newId(): string {
    return crypto.randomUUID();
  }
}
