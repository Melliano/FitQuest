import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { createQuestStoreMock, provideQuestStoreMock } from '@core/quest/quest.store.mock';
import { aQuest, weighIn } from '../../../testing/builders/quest';
import { getButton, getByText } from '../../../testing/dom';
import { WeightHistoryPage } from './weight-history.page';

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

  it('starts on weeks', async () => {
    const { element } = await setup();

    expect(getByText(element, 'Week of')).toBeTruthy();
    expect(getByText(element, '7 Dec')).toBeTruthy();
  });

  it('switches to months', async () => {
    const { fixture, element } = await setup();

    getButton(element, 'Month').click();
    await fixture.whenStable();

    expect(getByText(element, 'December')).toBeTruthy();
    expect(getByText(element, 'November')).toBeTruthy();
  });
});
