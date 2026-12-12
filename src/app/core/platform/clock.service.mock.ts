import { signal, type Provider } from '@angular/core';
import type { IsoDate } from '@shared/models/iso-date.models';
import { ClockService } from './clock.service';

export function createClockServiceMock(today = '2026-12-12' as IsoDate) {
  let next = 0;
  return {
    $today: signal(today),
    refresh: vi.fn<ClockService['refresh']>(),
    watchForNewDay: vi.fn<ClockService['watchForNewDay']>(),
    newId: vi.fn<ClockService['newId']>(() => `id-${++next}`),
  } satisfies Partial<ClockService>;
}

export type ClockServiceMock = ReturnType<typeof createClockServiceMock>;

export function provideClockServiceMock(mock = createClockServiceMock()): Provider {
  return { provide: ClockService, useValue: mock };
}
