import { TestBed } from '@angular/core/testing';
import { provideIonicAngular } from '@ionic/angular';
import { sparklesOutline } from 'ionicons/icons';
import { getButton } from '../../../testing/dom';
import { WhatsNewSheet } from './whats-new-sheet';

describe('WhatsNewSheet', () => {
  async function setup() {
    TestBed.configureTestingModule({ providers: [provideIonicAngular()] });
    const fixture = TestBed.createComponent(WhatsNewSheet);
    fixture.componentRef.setInput('notes', [
      {
        id: 1,
        kind: 'new',
        icon: sparklesOutline,
        title: 'Best sets on your lifts',
        text: 'Each lift shows your best set.',
        link: '/today/lifts',
      },
    ]);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it("heads the notes with What's new", async () => {
    const { element } = await setup();

    expect(element.querySelector('h1')?.textContent).toBe("What's new");
    expect(element.textContent).toContain('Best sets on your lifts');
  });

  it('closes with Got it, and passes Show me on', async () => {
    const { fixture, element } = await setup();
    const events: string[] = [];
    fixture.componentInstance.done.subscribe(() => events.push('done'));
    fixture.componentInstance.show.subscribe((link) => events.push(link));

    getButton(element, 'Show me ›').click();
    getButton(element, 'Got it').click();

    expect(events).toEqual(['/today/lifts', 'done']);
  });

  it('offers See all only when there are more notes', async () => {
    const { fixture, element } = await setup();
    expect(element.textContent).not.toContain('See all');
    const seen: string[] = [];
    fixture.componentInstance.seeAll.subscribe(() => seen.push('all'));

    fixture.componentRef.setInput('more', 2);
    await fixture.whenStable();
    getButton(element, 'And 2 more · See all').click();

    expect(seen).toEqual(['all']);
  });
});
