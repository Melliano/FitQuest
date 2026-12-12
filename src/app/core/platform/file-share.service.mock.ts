import type { Provider } from '@angular/core';
import { FileShareService } from './file-share.service';

export function createFileShareServiceMock() {
  return {
    saveTextFile: vi.fn<FileShareService['saveTextFile']>().mockResolvedValue('shared'),
    readTextFile: vi.fn<FileShareService['readTextFile']>().mockResolvedValue(''),
  } satisfies Partial<FileShareService>;
}

export type FileShareServiceMock = ReturnType<typeof createFileShareServiceMock>;

export function provideFileShareServiceMock(mock = createFileShareServiceMock()): Provider {
  return { provide: FileShareService, useValue: mock };
}
