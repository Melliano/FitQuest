import type { Provider } from '@angular/core';
import { LocalStorageService } from './local-storage.service';

export function createLocalStorageServiceMock() {
  return {
    read: vi.fn<LocalStorageService['read']>().mockReturnValue(undefined),
    write: vi.fn<LocalStorageService['write']>(),
  } satisfies Partial<LocalStorageService>;
}

export type LocalStorageServiceMock = ReturnType<typeof createLocalStorageServiceMock>;

export function provideLocalStorageServiceMock(mock = createLocalStorageServiceMock()): Provider {
  return { provide: LocalStorageService, useValue: mock };
}
