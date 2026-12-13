import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { createToastServiceMock, provideToastServiceMock } from '@core/error/toast.service.mock';
import { createClockServiceMock, provideClockServiceMock } from '@core/platform/clock.service.mock';
import { createQuestStoreMock, provideQuestStoreMock } from '@core/quest/quest.store.mock';
import type { QuestData } from '@core/models/quest.models';
import { aQuest, aRun } from '../../../testing/builders/quest';
import { getByText } from '../../../testing/dom';
import { TodayPage } from './today.page';

describe('TodayPage', () => {
  async function setup(data: QuestData = aQuest({ workouts: [aRun('2026-12-12', 5.2)] })) {
    const clock = createClockServiceMock();
    const store = createQuestStoreMock(data);
    const toasts = createToastServiceMock();
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        provideClockServiceMock(clock),
        provideToastServiceMock(toasts),
        provideQuestStoreMock(store),
      ],
    });
    const fixture = TestBed.createComponent(TodayPage);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, clock, store, toasts };
  }

  it("shows today's missions and the points balance from the store", async () => {
    const { element } = await setup();

    expect(getByText(element, 'Run day · 5.2 km')).toBeTruthy();
    expect(getByText(element, "Log today's calories")).toBeTruthy();
    expect(getByText(element, '302')).toBeTruthy();
  });

  function getButtonByLabel(root: HTMLElement, label: string): HTMLElement {
    const button = root.querySelector<HTMLElement>(`button[aria-label="${label}"]`);
    if (!button) {
      throw new Error(`No button "${label}".`);
    }
    return button;
  }

  it('marks a rest day as rested when it is tapped', async () => {
    const data = aQuest();
    const { element, store } = await setup(
      aQuest({ settings: { ...data.settings, plan: { ...data.settings.plan, sat: 'rest' } } }),
    );

    getButtonByLabel(element, 'Rest day, Tap once you’ve taken it easy').click();

    expect(store.toggleRestToday).toHaveBeenCalledOnce();
  });

  it('checks the date each time the tab is shown', async () => {
    const { fixture, clock } = await setup();

    fixture.componentInstance.ionViewWillEnter();

    expect(clock.refresh).toHaveBeenCalledOnce();
  });

  function day(root: HTMLElement, label: string): HTMLElement {
    const button = root.querySelector<HTMLElement>(`button[aria-label="${label}"]`);
    if (!button) {
      throw new Error(`No day button "${label}".`);
    }
    return button;
  }

  it('swaps two days when one is picked up and dropped on another, with Undo', async () => {
    const { fixture, element, store, toasts } = await setup(aQuest());
    toasts.showUndo.mockResolvedValue('undo');
    const before = store.$data().settings.plan;

    day(element, 'Saturday, run, today').click();
    fixture.detectChanges();
    day(element, 'Sunday, rest').click();
    await fixture.whenStable();

    expect(store.changePlan).toHaveBeenNthCalledWith(1, { ...before, sat: 'rest', sun: 'run' });
    expect(toasts.showUndo).toHaveBeenCalledWith('Sat is now Rest, Sun is Run');
    expect(store.changePlan).toHaveBeenNthCalledWith(2, before);
  });

  it('keeps days already done out of reach', async () => {
    const { element } = await setup();

    expect(element.querySelector('button[aria-label^="Saturday"]')).toBeNull();
    expect(getByText(element, 'Hold a day and drag it onto another to swap them.')).toBeTruthy();
  });
});
