import { Injectable, inject } from '@angular/core';
import { StorageService } from '@core/platform/storage.service';
import type { QuestData } from '@core/models/quest.models';
import { emptyQuest } from './defaults';
import { parseStoredQuest, toStoredQuest } from './quest.schema';

const STORAGE_KEY = 'fitquest';

/**
 * Loads and saves all of FitQuest's data. It's the seam where a real backend slots in later:
 * the store only knows `load()` and `save()`.
 */
@Injectable({ providedIn: 'root' })
export class QuestRepository {
  private readonly storage = inject(StorageService);

  /** Saves run one after another, so a slow save can never overwrite a newer one. */
  private saving: Promise<void> = Promise.resolve();

  async load(): Promise<QuestData> {
    const stored = await this.storage.read(STORAGE_KEY);
    if (stored === undefined) {
      return emptyQuest();
    }
    const parsed = parseStoredQuest(stored);
    if (parsed === undefined) {
      // Keep the unreadable copy so nothing is lost, then start fresh.
      await this.storage.write(`${STORAGE_KEY}-unreadable-${Date.now()}`, stored);
      return emptyQuest();
    }
    return parsed;
  }

  save(data: QuestData): Promise<void> {
    this.saving = this.saving
      .catch(() => undefined)
      .then(() => this.storage.write(STORAGE_KEY, toStoredQuest(data)));
    return this.saving;
  }
}
