import type { Provider } from '@angular/core';
import { HapticsService } from './haptics.service';

export function createHapticsServiceMock() {
  return { tap: vi.fn<HapticsService['tap']>() } satisfies Partial<HapticsService>;
}

export type HapticsServiceMock = ReturnType<typeof createHapticsServiceMock>;

export function provideHapticsServiceMock(mock = createHapticsServiceMock()): Provider {
  return { provide: HapticsService, useValue: mock };
}
