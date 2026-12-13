import { inject } from '@angular/core';
import { Router, type UrlTree } from '@angular/router';
import type { QuestData } from '@core/models/quest.models';
import { QuestStore } from './quest.store';

/** Set up once there's a weight to count from: the welcome screen logs the first weigh-in. */
export function isSetUp(data: QuestData): boolean {
  return data.weighIns.length > 0;
}

/** Sends a new install (or one that started again) to the welcome screen first. */
export function setUpGuard(): true | UrlTree {
  return isSetUp(inject(QuestStore).$data()) || inject(Router).createUrlTree(['/welcome']);
}

/** Keeps the welcome screen out of reach once the app is set up. */
export function notSetUpGuard(): true | UrlTree {
  return !isSetUp(inject(QuestStore).$data()) || inject(Router).createUrlTree(['/today']);
}
