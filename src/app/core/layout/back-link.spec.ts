import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, type Routes } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { backLink, type BackLink } from './back-link';

@Component({ selector: 'app-stub-page', template: '' })
class StubPage {
  readonly back = backLink();
}

// The same shape as app.routes.ts: componentless mounts that name the origin, and lazy-style
// children ('' inherits the mount's data; deeper screens name their own parent).
const routes: Routes = [
  {
    path: 'today',
    children: [
      { path: '', component: StubPage },
      {
        path: 'weight',
        data: { backText: 'Today' },
        children: [
          { path: '', component: StubPage },
          { path: 'goal', data: { backText: 'Weight' }, component: StubPage },
        ],
      },
    ],
  },
  {
    path: 'goals',
    children: [
      {
        path: 'lifts',
        data: { backText: 'Goals' },
        children: [{ path: ':id/edit', data: { backText: 'Bench press' }, component: StubPage }],
      },
    ],
  },
];

async function backAt(url: string): Promise<BackLink | undefined> {
  TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
  const harness = await RouterTestingHarness.create();
  const page = await harness.navigateByUrl(url, StubPage);
  return page.back;
}

describe('backLink', () => {
  it('has no Back at the top of a tab', async () => {
    expect(await backAt('/today')).toBeUndefined();
  });

  it('goes back to the screen it was opened from, named by the mount', async () => {
    expect(await backAt('/today/weight')).toEqual({ href: '/today', text: 'Today' });
  });

  it('goes back one screen from deeper in, ignoring query params', async () => {
    expect(await backAt('/today/weight/goal?from=x')).toEqual({
      href: '/today/weight',
      text: 'Weight',
    });
    TestBed.resetTestingModule();
    expect(await backAt('/goals/lifts/abc/edit')).toEqual({
      href: '/goals/lifts/abc',
      text: 'Bench press',
    });
  });
});
