import {
  type ApplicationConfig,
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
import { GlobalErrorHandler } from '@core/error/global-error-handler';
import { ClockService } from '@core/platform/clock.service';
import { LocalStorageService } from '@core/platform/local-storage.service';
import { QuestStore } from '@core/quest/quest.store';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    provideIonicAngular({ mode: 'ios' }),
    provideRouter(routes, withPreloading(PreloadAllModules), withComponentInputBinding()),
    provideAppInitializer(() => {
      inject(QuestStore).load();
      inject(ClockService).watchForNewDay();
      // Not awaited: start-up shouldn't wait for the browser's answer.
      void inject(LocalStorageService).requestPersistence();
    }),
    // Caches the app so it opens offline once installed on the Home Screen.
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
