import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import {
  createWhatsNewServiceMock,
  provideWhatsNewServiceMock,
  type WhatsNewServiceMock,
} from '@core/whats-new/whats-new.service.mock';
import { aNote } from '../../../testing/builders/whats-new';
import { getButton } from '../../../testing/dom';
import { TabsPage, WHATS_NEW_DELAY_MS } from './tabs.page';

async function setup(whatsNew: WhatsNewServiceMock = createWhatsNewServiceMock()) {
  TestBed.configureTestingModule({
    providers: [provideIonicAngular(), provideRouter([]), provideWhatsNewServiceMock(whatsNew)],
  });
  const fixture = TestBed.createComponent(TabsPage);
  await fixture.whenStable();
  return { fixture, element: fixture.nativeElement as HTMLElement, whatsNew };
}

describe('TabsPage', () => {
  it('has the five tabs from the design, in order', async () => {
    const { element } = await setup();

    const tabs = [...element.querySelectorAll('ion-tab-button')].map((tab) => [
      tab.textContent.trim(),
      (tab as HTMLElement & { tab?: string }).tab,
    ]);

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
    const { fixture, element } = await setup();
    const tabs = element.querySelector('ion-tabs');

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

describe("TabsPage What's new", () => {
  afterEach(() => {
    // An earlier test's sheet can still be leaving the page.
    document.querySelectorAll('ion-modal').forEach((m) => {
      m.remove();
    });
  });

  /** Starts the page with no wait before the sheet, and lets that wait pass. */
  async function started(whatsNew: WhatsNewServiceMock) {
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        provideWhatsNewServiceMock(whatsNew),
        { provide: WHATS_NEW_DELAY_MS, useValue: 0 },
      ],
    });
    const fixture = TestBed.createComponent(TabsPage);
    fixture.detectChanges();
    const before = modal().isOpen;
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
    return { fixture, whatsNew, before };
  }

  /** Ionic moves an open modal out of the page, so look for it anywhere. */
  function modal(): HTMLIonModalElement {
    const found = [...document.querySelectorAll('ion-modal')].at(-1);
    if (!found) {
      throw new Error('No modal.');
    }
    return found;
  }

  /** The sheet finishes closing, as Ionic says once its animation is done. */
  function sheetGone(): void {
    modal().dispatchEvent(new CustomEvent('didDismiss'));
  }

  it('opens the sheet shortly after start-up when there are notes not yet seen', async () => {
    const notes = [aNote({ id: 2, title: 'Best sets on your lifts' }), aNote({ id: 1 })];
    const { before } = await started(createWhatsNewServiceMock(notes));

    expect(before).toBe(false);
    expect(modal().isOpen).toBe(true);
    expect(document.body.textContent).toContain('Best sets on your lifts');
  });

  it('stays shut when every note has been seen', async () => {
    await started(createWhatsNewServiceMock());

    expect(modal().isOpen).toBe(false);
  });

  it('marks the notes seen once the sheet has closed', async () => {
    const { fixture, whatsNew } = await started(createWhatsNewServiceMock([aNote({ id: 1 })]));

    getButton(document.body, 'Got it').click();
    await fixture.whenStable();
    expect(modal().isOpen).toBe(false);
    sheetGone();
    await fixture.whenStable();

    expect(whatsNew.markAllSeen).toHaveBeenCalledOnce();
  });

  it('opens the screen a note is about once the sheet has gone', async () => {
    const notes = [aNote({ id: 1, link: '/today/points' })];
    const { fixture, whatsNew } = await started(createWhatsNewServiceMock(notes));
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    getButton(document.body, 'Show me ›').click();
    await fixture.whenStable();
    expect(navigate).not.toHaveBeenCalled();
    sheetGone();
    await fixture.whenStable();

    expect(whatsNew.markAllSeen).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledExactlyOnceWith('/today/points');
  });

  it('lists four notes and opens the rest on Settings › What’s new', async () => {
    const notes = [6, 5, 4, 3, 2, 1].map((id) => aNote({ id }));
    const { fixture } = await started(createWhatsNewServiceMock(notes));
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    expect(document.body.querySelectorAll('app-whats-new-sheet li')).toHaveLength(4);
    getButton(document.body, 'And 2 more · See all').click();
    await fixture.whenStable();
    sheetGone();
    await fixture.whenStable();

    expect(navigate).toHaveBeenCalledExactlyOnceWith('/settings/whats-new');
  });
});
