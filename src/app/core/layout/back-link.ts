import { inject } from '@angular/core';
import { ActivatedRoute, type ActivatedRouteSnapshot } from '@angular/router';

/** Where a screen's Back button goes, and what it says: "‹ Today". */
export interface BackLink {
  /** The screen it was opened from: its parent URL, so Back works after a reload too. */
  readonly href: string;
  /** The origin's name, from the route's `backText` data (app.routes.ts). */
  readonly text: string;
}

/**
 * The navigation rule: tapping anything inside a screen pushes the next screen onto the current
 * tab (only the tab bar switches tabs), so Back, and swiping back, return straight to where it was
 * opened from. app.routes.ts mounts each pushed screen under every screen that opens it and names
 * the origin in `data.backText`.
 */
export function toBackLink(route: ActivatedRouteSnapshot): BackLink | undefined {
  const text: unknown = route.data['backText'];
  if (typeof text !== 'string') {
    return undefined;
  }
  const segments = route.pathFromRoot.flatMap((r) => r.url.map((s) => s.path));
  return { href: `/${segments.slice(0, -1).join('/')}`, text };
}

/**
 * For a page: its Back link, or undefined at the top of a tab. Call it in a field initializer:
 *
 *   protected readonly back = backLink();
 */
export function backLink(): BackLink | undefined {
  return toBackLink(inject(ActivatedRoute).snapshot);
}
