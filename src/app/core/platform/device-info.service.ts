import { DOCUMENT, inject, Injectable } from '@angular/core';
import { isNativeApp } from './native';

/** What a bug report needs to know about the phone. Nothing from the person's data. */
export interface DeviceInfo {
  /** "iPhone app", "Home Screen web app" or "Browser". */
  readonly app: string;
  /** "390 × 844". */
  readonly screen: string;
  readonly userAgent: string;
}

/** Reads the browser's details for feedback reports. */
@Injectable({ providedIn: 'root' })
export class DeviceInfoService {
  private readonly window = inject(DOCUMENT).defaultView;

  describe(): DeviceInfo {
    const win = this.window;
    if (!win) {
      return { app: 'Unknown', screen: 'Unknown', userAgent: 'Unknown' };
    }
    const homeScreen =
      typeof win.matchMedia === 'function' && win.matchMedia('(display-mode: standalone)').matches;
    return {
      app: isNativeApp() ? 'iPhone app' : homeScreen ? 'Home Screen web app' : 'Browser',
      screen: `${win.screen.width} × ${win.screen.height}`,
      userAgent: win.navigator.userAgent,
    };
  }
}
