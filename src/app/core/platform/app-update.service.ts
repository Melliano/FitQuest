import { DOCUMENT, inject, Injectable, InjectionToken } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { SwUpdate } from '@angular/service-worker';
import { filter, map } from 'rxjs';

/** Reloads the page. A token so tests can swap it out. */
export const RELOAD_PAGE = new InjectionToken<() => void>('RELOAD_PAGE', {
  providedIn: 'root',
  factory: () => {
    const location = inject(DOCUMENT).location;
    return () => {
      location.reload();
    };
  },
});

/**
 * Keeps the web app on the latest deploy. On its own the service worker only checks when the app
 * opens and switches the time after, and an iPhone home screen app rarely really reopens. So each
 * time the app comes back to the front, this checks for a new version and, if there is one,
 * reloads into it straight away: nothing is half-typed at that moment and all data is already saved.
 */
@Injectable({ providedIn: 'root' })
export class AppUpdateService {
  private readonly updates = inject(SwUpdate);
  private readonly document = inject(DOCUMENT);
  private readonly reload = inject(RELOAD_PAGE);

  /** True once the service worker has downloaded a newer version than the one running. */
  private readonly $downloaded = toSignal(
    this.updates.versionUpdates.pipe(
      filter((event) => event.type === 'VERSION_READY'),
      map(() => true),
    ),
    { initialValue: false },
  );

  /** Called once at start-up. Does nothing where there's no service worker (dev, the iOS app). */
  watch(): void {
    if (!this.updates.isEnabled) {
      return;
    }
    this.document.addEventListener('visibilitychange', () => {
      if (this.document.visibilityState === 'visible') {
        void this.updateNow();
      }
    });
  }

  /** Switches to a newer version if one is ready or can be fetched now. True if it reloads. */
  async updateNow(): Promise<boolean> {
    try {
      const ready = this.$downloaded() || (await this.updates.checkForUpdate());
      if (!ready) {
        return false;
      }
      await this.updates.activateUpdate();
    } catch {
      // Offline or the site is mid-deploy: keep the version that works and try next time.
      return false;
    }
    this.reload();
    return true;
  }
}
