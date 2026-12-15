import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { createQuestStoreMock, provideQuestStoreMock } from '@core/quest/quest.store.mock';
import { aQuest, weighIn } from '../../../testing/builders/quest';
import { getButton, getByText } from '../../../testing/dom';
import { WeightHistoryPage } from './weight-history.page';

function byLabel(root: HTMLElement, label: string): HTMLElement {
  const match = root.querySelector<HTMLElement>(`[aria-label="${label}"]`);
  if (!match) {
    throw new Error(`Nothing labelled "${label}".`);
  }
  return match;
}

describe('WeightHistoryPage', () => {
  async function setup() {
    const store = createQuestStoreMock(
      aQuest({ weighIns: [weighIn('2026-11-28', 85.2), weighIn('2026-12-12', 84.4)] }),
    );
    TestBed.configureTestingModule({
      providers: [provideIonicAngular(), provideRouter([]), provideQuestStoreMock(store)],
    });
    const fixture = TestBed.createComponent(WeightHistoryPage);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('starts on this month, day by day', async () => {
    const { element } = await setup();

    expect(getByText(element, 'December 2026')).toBeTruthy();
    expect(getByText(element, 'This week')).toBeTruthy();
    expect(getByText(element, '84.4')).toBeTruthy();
  });

  it('steps back a month', async () => {
    const { fixture, element } = await setup();

    byLabel(element, 'Previous month').click();
    await fixture.whenStable();

    expect(getByText(element, 'November 2026')).toBeTruthy();
  });

  it('switches to months and opens a month day by day', async () => {
    const { fixture, element } = await setup();

    getButton(element, 'Month').click();
    await fixture.whenStable();
    expect(getByText(element, 'Change each month (kg)')).toBeTruthy();

    byLabel(element, 'See each day in November').click();
    await fixture.whenStable();

    expect(getByText(element, 'November 2026')).toBeTruthy();
  });

  it('switches to weeks', async () => {
    const { fixture, element } = await setup();

    getButton(element, 'Week').click();
    await fixture.whenStable();

    expect(getByText(element, 'Week of')).toBeTruthy();
  });
});
