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
