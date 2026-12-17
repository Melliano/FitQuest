import { computed, inject, Injectable, InjectionToken, signal } from '@angular/core';
import type { WhatsNewNote } from '@core/models/whats-new.models';
import { StorageService } from '@core/platform/storage.service';
import { newestId, unseenNotes } from './unseen';
import { WHATS_NEW } from './whats-new';
import { parseStoredWhatsNew } from './whats-new.schema';

/** The notes built into this version. A token so tests can give their own. */
export const WHATS_NEW_NOTES = new InjectionToken<readonly WhatsNewNote[]>('WHATS_NEW_NOTES', {
  providedIn: 'root',
  factory: () => WHATS_NEW,
});

const STORAGE_KEY = 'fitquest-whats-new';

/**
 * Remembers which "What's new" notes this phone has shown. It's kept apart from the quest data,
 * so restoring a backup or starting again never brings old notes back. A phone that never saved
 * anything (it used FitQuest before notes existed) has seen none of them.
 */
@Injectable({ providedIn: 'root' })
export class WhatsNewService {
  private readonly storage = inject(StorageService);
  private readonly notes = inject(WHATS_NEW_NOTES);

  private readonly $seenUpToState = signal<number | undefined>(undefined);

  /** Every note, newest first. */
  readonly $all = computed(() => unseenNotes(this.notes, 0));
  /** Notes this phone hasn't shown yet, newest first. Empty until `load()` has finished. */
  readonly $unseen = computed(() => {
    const seenUpTo = this.$seenUpToState();
    return seenUpTo === undefined ? [] : unseenNotes(this.notes, seenUpTo);
  });

  /** Called once at start-up. */
  async load(): Promise<void> {
    const stored = parseStoredWhatsNew(await this.storage.read(STORAGE_KEY));
    this.$seenUpToState.set(stored?.seenUpTo ?? 0);
  }

  /** Every note in this version counts as shown from now on. */
  async markAllSeen(): Promise<void> {
    const seenUpTo = newestId(this.notes);
    this.$seenUpToState.set(seenUpTo);
    await this.storage.write(STORAGE_KEY, { seenUpTo });
  }
}
