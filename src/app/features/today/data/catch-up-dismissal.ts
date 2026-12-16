import { Injectable, inject, signal } from '@angular/core';
import { StorageService } from '@core/platform/storage.service';
import type { IsoDate } from '@shared/models/iso-date.models';
import { parseIsoDate } from '@shared/util/dates';

const KEY = 'fitquest-catch-up-dismissed';

/**
 * The day the "Forgot to tick…" card was swiped away, so it stays away for the rest of that day
 * (and after a restart) and comes back tomorrow if something is still open. A screen setting, not
 * quest data, so it lives under its own key and backups leave it out.
 */
@Injectable({ providedIn: 'root' })
export class CatchUpDismissal {
  private readonly storage = inject(StorageService);
  private readonly $dismissedOnState = signal<IsoDate | undefined>(undefined);
  readonly $dismissedOn = this.$dismissedOnState.asReadonly();

  constructor() {
    void this.load();
  }

  dismiss(day: IsoDate): void {
    this.$dismissedOnState.set(day);
    void this.storage.write(KEY, { day });
  }

  private async load(): Promise<void> {
    const saved = await this.storage.read(KEY);
    const day =
      typeof saved === 'object' && saved !== null && 'day' in saved && typeof saved.day === 'string'
        ? parseIsoDate(saved.day)
        : undefined;
    if (day !== undefined && this.$dismissedOnState() === undefined) {
      this.$dismissedOnState.set(day);
    }
  }
}
