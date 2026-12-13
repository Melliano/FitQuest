import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { provideToastServiceMock } from '@core/error/toast.service.mock';
import { createClockServiceMock, provideClockServiceMock } from '@core/platform/clock.service.mock';
import { createQuestStoreMock, provideQuestStoreMock } from '@core/quest/quest.store.mock';
import { aQuest, aRun } from '../../../testing/builders/quest';
import { getButton, getByText } from '../../../testing/dom';
import { TodayPage } from './today.page';

describe('TodayPage', () => {
  async function setup() {
    const clock = createClockServiceMock();
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        provideClockServiceMock(clock),
        provideToastServiceMock(),
        provideQuestStoreMock(
          createQuestStoreMock(aQuest({ workouts: [aRun('2026-12-12', 5.2)] })),
        ),
      ],
    });
    const fixture = TestBed.createComponent(TodayPage);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, clock };
  }

  it("shows today's missions and the points balance from the store", async () => {
    const { element } = await setup();

    expect(getByText(element, 'Run day · 5.2 km')).toBeTruthy();
    expect(getByText(element, "Log today's calories")).toBeTruthy();
    expect(getByText(element, '302')).toBeTruthy();
  });

  it('checks the date each time the tab is shown', async () => {
    const { fixture, clock } = await setup();

    fixture.componentInstance.ionViewWillEnter();

    expect(clock.refresh).toHaveBeenCalledOnce();
  });

  it('offers to edit the weekly plan', async () => {
    const { element } = await setup();

    expect(getButton(element, 'Edit')).toBeTruthy();
  });
});
