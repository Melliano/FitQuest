import { TestBed } from '@angular/core/testing';
import { DeviceInfoService } from './device-info.service';

describe('DeviceInfoService', () => {
  it('describes a browser with its screen and user agent', () => {
    const info = TestBed.inject(DeviceInfoService).describe();

    expect(info).toEqual({
      app: 'Browser',
      screen: `${screen.width} × ${screen.height}`,
      userAgent: navigator.userAgent,
    });
  });
});
