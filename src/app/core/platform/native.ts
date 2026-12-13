import { Capacitor } from '@capacitor/core';

/** True inside the installed iOS app, false in a browser. */
export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}
