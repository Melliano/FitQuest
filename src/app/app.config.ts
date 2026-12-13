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
import { isNativeApp } from '@core/platform/native';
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
    // Caches the web build so it opens offline. The iOS app ships its files, so it needs none.
    provideServiceWorker('ngsw-worker.js', {
      enabled: !isDevMode() && !isNativeApp(),
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
};
