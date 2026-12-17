import { signal, type Provider } from '@angular/core';
import type { WhatsNewNote } from '@core/models/whats-new.models';
import { WhatsNewService } from './whats-new.service';

export function createWhatsNewServiceMock(unseen: readonly WhatsNewNote[] = []) {
  return {
    $all: signal<readonly WhatsNewNote[]>(unseen),
    $unseen: signal<readonly WhatsNewNote[]>(unseen),
    load: vi.fn<WhatsNewService['load']>().mockResolvedValue(undefined),
    markAllSeen: vi.fn<WhatsNewService['markAllSeen']>().mockResolvedValue(undefined),
  } satisfies Partial<WhatsNewService>;
}

export type WhatsNewServiceMock = ReturnType<typeof createWhatsNewServiceMock>;

export function provideWhatsNewServiceMock(mock = createWhatsNewServiceMock()): Provider {
  return { provide: WhatsNewService, useValue: mock };
}
