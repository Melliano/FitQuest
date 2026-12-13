import { DOCUMENT, effect, inject, Injectable, Injector, type Signal } from '@angular/core';
import type { Theme } from '@core/models/quest.models';

/**
 * Light, dark or match the phone (Settings → Appearance). tokens.css follows the phone unless
 * <html> has a `light` or `dark` class, which this sets.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);

  /** Keeps <html> in step with `$theme`. Called once at start-up. */
  follow($theme: Signal<Theme>): void {
    effect(
      () => {
        const theme = $theme();
        const root = this.document.documentElement.classList;
        root.toggle('light', theme === 'light');
        root.toggle('dark', theme === 'dark');
      },
      { injector: this.injector },
    );
  }
}
