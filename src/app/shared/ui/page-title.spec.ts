import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { PageTitle } from './page-title';

describe('PageTitle', () => {
  async function setup(account: boolean): Promise<HTMLElement> {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(PageTitle);
    fixture.componentRef.setInput('title', 'Goals');
    fixture.componentRef.setInput('account', account);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the user icon that opens Settings on a tab screen', async () => {
    const element = await setup(true);

    expect(element.querySelector('a[aria-label="Settings"]')?.getAttribute('href')).toBe(
      '/settings',
    );
  });

  it('leaves the user icon off other screens', async () => {
    const element = await setup(false);

    expect(element.querySelector('a[aria-label="Settings"]')).toBeNull();
  });
});
