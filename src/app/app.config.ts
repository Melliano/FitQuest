import {
  type ApplicationConfig,
  computed,
  ErrorHandler,
  inject,
  isDevMode,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  PreloadAllModules,
  provideRouter,
  withComponentInputBinding,
  withPreloading,
} from '@angular/router';
import { provideServiceWorker } from '@angular/service-worker';
import { provideIonicAngular } from '@ionic/angular';
import { fadeTransition, prefersReducedMotion } from '@shared/ui/motion';
import { GlobalErrorHandler } from '@core/error/global-error-handler';
import { AppUpdateService } from '@core/platform/app-update.service';
import { ClockService } from '@core/platform/clock.service';
import { isNativeApp } from '@core/platform/native';
import { StorageService } from '@core/platform/storage.service';
import { ThemeService } from '@core/platform/theme.service';
import { QuestStore } from '@core/quest/quest.store';
import { WhatsNewService } from '@core/whats-new/whats-new.service';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    // With "Reduce motion" on, every screen change fades instead of sliding.
    provideIonicAngular({
      mode: 'ios',
      ...(prefersReducedMotion() ? { navAnimation: fadeTransition } : {}),
    }),
    provideRouter(routes, withPreloading(PreloadAllModules), withComponentInputBinding()),
    provideAppInitializer(() => {
      inject(ClockService).watchForNewDay();
      inject(AppUpdateService).watch();
      if (!isNativeApp()) {
        // Not awaited: start-up shouldn't wait for the browser's answer.
        void inject(StorageService).requestPersistence();
      }
      const store = inject(QuestStore);
      inject(ThemeService).follow(computed(() => store.$data().settings.theme));
      // Start-up waits for the saved data, so no screen ever shows empty data first.
      return Promise.all([store.load(), inject(WhatsNewService).load()]);
    }),
    // Caches the web build so it opens offline. The iOS app ships its files, so it needs none.
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode() && !isNativeApp(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
