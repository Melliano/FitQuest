import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { createQuestStoreMock, provideQuestStoreMock } from '@core/quest/quest.store.mock';
import { aQuest, aRun } from '../../../testing/builders/quest';
import { getButton, getByText } from '../../../testing/dom';
import { PointsDayPage } from './points-day.page';
import { PointsPage } from './points.page';

describe('PointsPage', () => {
  async function setup() {
    const store = createQuestStoreMock(
      aQuest({ workouts: [aRun('2026-11-30', 5.2), aRun('2026-12-10', 3)] }),
    );
    TestBed.configureTestingModule({
      providers: [provideIonicAngular(), provideRouter([]), provideQuestStoreMock(store)],
    });
    const fixture = TestBed.createComponent(PointsPage);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('shows how the balance adds up', async () => {
    const { element } = await setup();

    expect(element.querySelector('#sources-title')?.textContent).toMatch(
      /^Where the [\d,]+ came from$/,
    );
    expect(element.querySelector('a[aria-label^="Thursday 10 December"]')).toBeTruthy();
  });

  it('shows the week before on asking', async () => {
    const { fixture, element } = await setup();

    getButton(element, 'Show the week before').click();
    await fixture.whenStable();

    expect(element.querySelector('a[aria-label^="Monday 30 November"]')).toBeTruthy();
  });
});

describe('PointsDayPage', () => {
  it('shows a day mission by mission', async () => {
    const store = createQuestStoreMock(aQuest({ workouts: [aRun('2026-12-10', 3)] }));
    TestBed.configureTestingModule({
      providers: [provideIonicAngular(), provideRouter([]), provideQuestStoreMock(store)],
    });
    const fixture = TestBed.createComponent(PointsDayPage);
    fixture.componentRef.setInput('day', '2026-12-10');
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;

    expect(getByText(element, 'Thursday')).toBeTruthy();
    expect(getByText(element, 'Run · 3.0 km')).toBeTruthy();
  });
});
