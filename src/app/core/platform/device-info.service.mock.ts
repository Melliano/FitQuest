import type { Provider } from '@angular/core';
import { DeviceInfoService, type DeviceInfo } from './device-info.service';

export function createDeviceInfoServiceMock(
  info: DeviceInfo = { app: 'Browser', screen: '390 × 844', userAgent: 'Test phone' },
) {
  return {
    describe: vi.fn<DeviceInfoService['describe']>(() => info),
  } satisfies Partial<DeviceInfoService>;
}

export type DeviceInfoServiceMock = ReturnType<typeof createDeviceInfoServiceMock>;

export function provideDeviceInfoServiceMock(mock = createDeviceInfoServiceMock()): Provider {
  return { provide: DeviceInfoService, useValue: mock };
}
