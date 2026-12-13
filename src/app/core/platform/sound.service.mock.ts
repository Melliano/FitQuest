import type { Provider } from '@angular/core';
import { SoundService } from './sound.service';

export function createSoundServiceMock() {
  return { play: vi.fn<SoundService['play']>() } satisfies Partial<SoundService>;
}

export type SoundServiceMock = ReturnType<typeof createSoundServiceMock>;

export function provideSoundServiceMock(mock = createSoundServiceMock()): Provider {
  return { provide: SoundService, useValue: mock };
}
