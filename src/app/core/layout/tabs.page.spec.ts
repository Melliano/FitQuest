import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { TabsPage } from './tabs.page';

describe('TabsPage', () => {
  it('has the five tabs from the design, in order', async () => {
    TestBed.configureTestingModule({ providers: [provideIonicAngular(), provideRouter([])] });
    const fixture = TestBed.createComponent(TabsPage);
    await fixture.whenStable();

    const tabs = [...(fixture.nativeElement as HTMLElement).querySelectorAll('ion-tab-button')].map(
      (tab) => [tab.textContent.trim(), (tab as HTMLElement & { tab?: string }).tab],
    );

    expect(tabs).toEqual([
      ['Today', 'today'],
      ['Calories', 'calories'],
      ['Log', 'log'],
      ['Goals', 'goals'],
      ['Rewards', 'rewards'],
    ]);
  });
});

describe('TabsPage tab switch', () => {
  it('fades the new tab in for the moment of a switch only', async () => {
    TestBed.configureTestingModule({ providers: [provideIonicAngular(), provideRouter([])] });
    const fixture = TestBed.createComponent(TabsPage);
    await fixture.whenStable();
    const tabs = (fixture.nativeElement as HTMLElement).querySelector('ion-tabs');

    tabs?.dispatchEvent(new CustomEvent('ionTabsWillChange', { detail: { tab: 'goals' } }));
    await fixture.whenStable();
    expect(tabs?.classList.contains('tab-switching')).toBe(true);

    const end = new Event('animationend', { bubbles: true });
    Object.defineProperty(end, 'animationName', { value: 'tab-enter' });
    tabs?.dispatchEvent(end);
    await fixture.whenStable();
    expect(tabs?.classList.contains('tab-switching')).toBe(false);
  });
});
