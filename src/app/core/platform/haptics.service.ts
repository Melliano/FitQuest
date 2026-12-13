import { DOCUMENT, inject, Injectable } from '@angular/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { isNativeApp } from './native';

/** How strong a vibration feels: a light tap, a firmer one, or the iPhone's "success" pattern. */
export type HapticStrength = 'light' | 'medium' | 'success';

/**
 * Vibrations. The iPhone app uses the Taptic Engine; browsers that can vibrate (not Safari) get a
 * short buzz; anywhere else it does nothing.
 */
@Injectable({ providedIn: 'root' })
export class HapticsService {
  private readonly navigator = inject(DOCUMENT).defaultView?.navigator;

  tap(strength: HapticStrength): void {
    if (isNativeApp()) {
      void native(strength).catch(() => undefined);
      return;
    }
    if (this.navigator && typeof this.navigator.vibrate === 'function') {
      this.navigator.vibrate(webPattern(strength));
    }
  }
}

function native(strength: HapticStrength): Promise<void> {
  switch (strength) {
    case 'light':
      return Haptics.impact({ style: ImpactStyle.Light });
    case 'medium':
      return Haptics.impact({ style: ImpactStyle.Medium });
    case 'success':
      return Haptics.notification({ type: NotificationType.Success });
  }
}

function webPattern(strength: HapticStrength): number | number[] {
  switch (strength) {
    case 'light':
      return 8;
    case 'medium':
      return 15;
    case 'success':
      return [20, 40, 30];
  }
}
