import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import {
  createWhatsNewServiceMock,
  provideWhatsNewServiceMock,
} from '@core/whats-new/whats-new.service.mock';
import { aNote } from '../../../testing/builders/whats-new';
import { WhatsNewPage } from './whats-new.page';

describe('WhatsNewPage', () => {
  async function setup(notes = [aNote({ id: 1 })]) {
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        provideWhatsNewServiceMock(createWhatsNewServiceMock(notes)),
      ],
    });
    const fixture = TestBed.createComponent(WhatsNewPage);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('lists every note under the day it shipped', async () => {
    const element = await setup([
      aNote({ id: 2, released: '2026-12-17', title: 'One calorie mission', link: '/today/points' }),
      aNote({ id: 1, released: '2026-12-16', title: 'Daily steps' }),
    ]);

    const days = [...element.querySelectorAll('section')].map((s) => s.getAttribute('aria-label'));

    expect(days).toEqual(['Thu 17 Dec', 'Wed 16 Dec']);
    expect(element.textContent).toContain('One calorie mission');
    expect(element.textContent).not.toContain('Show me');
  });

  it('says so when there are no notes', async () => {
    const element = await setup([]);

    expect(element.textContent).toContain('Nothing yet.');
  });
});
