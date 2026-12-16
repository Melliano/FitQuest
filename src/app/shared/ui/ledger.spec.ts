import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { Ledger } from './ledger';

describe('Ledger', () => {
  it('shows each row with its points, as a link when it has one', async () => {
    TestBed.configureTestingModule({ providers: [provideIonicAngular(), provideRouter([])] });
    const fixture = TestBed.createComponent(Ledger);
    fixture.componentRef.setInput('ariaLabel', 'Day by day');
    fixture.componentRef.setInput('rows', [
      {
        id: '2026-12-15',
        title: 'Run + Back & biceps',
        detail: 'Every mission done · bonus',
        points: '+260',
        tone: 'earned',
        lead: { kind: 'date', top: 'TUE', bottom: '15' },
        link: '2026-12-15',
        label: 'Tuesday 15 December, +260 points',
      },
      { id: 'lie-in', title: 'Lie-in Sunday', points: '−800', tone: 'spent' },
    ]);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    const link = root.querySelector('a[aria-label="Tuesday 15 December, +260 points"]');
    expect(link?.getAttribute('href')).toBe('/2026-12-15');
    expect(root.querySelectorAll('a')).toHaveLength(1);
    expect(root.textContent).toContain('−800');
  });
});
