import type { Provider } from '@angular/core';
import { ToastService } from './toast.service';

export function createToastServiceMock() {
  return {
    show: vi.fn<ToastService['show']>().mockResolvedValue(undefined),
    showUndo: vi.fn<ToastService['showUndo']>().mockResolvedValue('dismissed'),
    showError: vi.fn<ToastService['showError']>().mockResolvedValue(undefined),
  } satisfies Partial<ToastService>;
}

export type ToastServiceMock = ReturnType<typeof createToastServiceMock>;

export function provideToastServiceMock(mock = createToastServiceMock()): Provider {
  return { provide: ToastService, useValue: mock };
}
