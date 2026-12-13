import type { Provider } from '@angular/core';
import { StorageService } from './storage.service';

export function createStorageServiceMock() {
  return {
    read: vi.fn<StorageService['read']>().mockResolvedValue(undefined),
    write: vi.fn<StorageService['write']>().mockResolvedValue(undefined),
    requestPersistence: vi.fn<StorageService['requestPersistence']>().mockResolvedValue(true),
  } satisfies Partial<StorageService>;
}

export type StorageServiceMock = ReturnType<typeof createStorageServiceMock>;

export function provideStorageServiceMock(mock = createStorageServiceMock()): Provider {
  return { provide: StorageService, useValue: mock };
}
