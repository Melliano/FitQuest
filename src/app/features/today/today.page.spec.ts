import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { createToastServiceMock, provideToastServiceMock } from '@core/error/toast.service.mock';
import { createClockServiceMock, provideClockServiceMock } from '@core/platform/clock.service.mock';
import { createQuestStoreMock, provideQuestStoreMock } from '@core/quest/quest.store.mock';
import {
  createFeedbackServiceMock,
  provideFeedbackServiceMock,
} from '@core/feedback/feedback.service.mock';
import type { QuestData } from '@core/models/quest.models';
import {
  aQuest,
  aRun,
  aRunWeek,
  calories,
  weighIn,
  planDay,
} from '../../../testing/builders/quest';
import { getButton, getByText } from '../../../testing/dom';
import { TodayPage } from './today.page';

describe('TodayPage', () => {
  async function setup(data: QuestData = aQuest({ workouts: [aRun('2026-12-12', 5.2)] })) {
    const clock = createClockServiceMock();
    const store = createQuestStoreMock(data);
    const toasts = createToastServiceMock();
    const feedback = createFeedbackServiceMock();
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        provideClockServiceMock(clock),
        provideToastServiceMock(toasts),
        provideQuestStoreMock(store),
        provideFeedbackServiceMock(feedback),
      ],
    });
    const fixture = TestBed.createComponent(TodayPage);
    await fixture.whenStable();
    return {
      fixture,
      element: fixture.nativeElement as HTMLElement,
      clock,
      store,
      toasts,
      feedback,
    };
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
      aQuest({ settings: { ...data.settings, plan: { ...data.settings.plan, sat: planDay() } } }),
    );

    getButtonByLabel(element, 'Rest day, Tap once you’ve taken it easy').click();

    expect(store.toggleRest).toHaveBeenCalledExactlyOnceWith('2026-12-12');
  });

  it('celebrates reaching a new level with the chord', async () => {
    const { fixture, element, store, feedback } = await setup(aQuest());
    const level = store.$summary().level;
    expect(element.querySelector('.just-done')).toBeNull();

    store.$data.update((d) => ({ ...d, workouts: [...d.workouts, aRun('2026-12-12', 10)] }));
    await fixture.whenStable();

    expect(store.$summary().level).toBeGreaterThan(level);
    expect(element.querySelectorAll('.just-done')).toHaveLength(1);
    expect(feedback.give).toHaveBeenCalledExactlyOnceWith('celebrate');
  });

  it('marks a mission done since Today last showed, without the chord', async () => {
    const { fixture, element, store, feedback } = await setup(
      aQuest({ calories: [calories('2026-12-12')] }),
    );

    store.$data.update((d) => ({ ...d, calories: [] }));
    await fixture.whenStable();
    store.$data.update((d) => ({ ...d, calories: [calories('2026-12-12')] }));
    await fixture.whenStable();

    expect(element.querySelectorAll('.just-done')).toHaveLength(1);
    expect(feedback.give).not.toHaveBeenCalled();
  });

  it('unticks a done mission by taking back what was logged, and puts it back on Undo', async () => {
    const { fixture, element, store, toasts, feedback } = await setup();
    const removed = { workouts: store.$data().workouts, calories: [], weighIns: [], steps: [] };
    store.untickMission.mockReturnValue(removed);
    toasts.showUndo.mockResolvedValue('undo');

    const run = element.querySelector<HTMLElement>('button[aria-label^="Untick Run day"]');
    run?.click();
    await fixture.whenStable();

    expect(store.untickMission).toHaveBeenCalledExactlyOnceWith('session-0', '2026-12-12');
    expect(toasts.showUndo).toHaveBeenCalledWith('Run day · 5.2 km unticked');
    expect(store.restoreUnticked).toHaveBeenCalledExactlyOnceWith(removed);
    expect(feedback.give.mock.calls).toEqual([['untick'], ['tick']]);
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

    expect(store.changePlan).toHaveBeenNthCalledWith(1, {
      ...before,
      sat: planDay(),
      sun: planDay('run'),
    });
    expect(toasts.showUndo).toHaveBeenCalledWith('Sat is now Rest, Sun is Run');
    expect(store.changePlan).toHaveBeenNthCalledWith(2, before);
  });

  it('keeps days already done out of reach', async () => {
    const { element } = await setup();

    expect(element.querySelector('app-week-plan button[aria-label^="Saturday"]')).toBeNull();
    expect(getByText(element, 'Hold a day and drag it onto another to swap them.')).toBeTruthy();
  });

  it('nudges about a missed day and shows its missions to catch up, then goes back to today', async () => {
    const { fixture, element } = await setup(aQuest({ weighIns: [weighIn('2026-12-11', 85)] }));

    expect(getByText(element, 'Forgot to tick yesterday?')).toBeTruthy();
    element.querySelector<HTMLElement>('button.catch-up')?.click();
    await fixture.whenStable();

    expect(getByText(element, "Friday's missions")).toBeTruthy();
    expect(getByText(element, 'Catching up Fri 11 Dec · yesterday')).toBeTruthy();
    expect(getByText(element, 'Clear all 3 on Friday')).toBeTruthy();
    expect(element.querySelector('app-week-plan')).toBeNull();

    getButton(element, 'Back to today').click();
    await fixture.whenStable();

    expect(getByText(element, "Today's missions")).toBeTruthy();
    expect(element.querySelector('app-week-plan')).not.toBeNull();
  });

  it('marks an earlier rest day as rested for that day', async () => {
    const { fixture, element, store } = await setup(
      aQuest({ weighIns: [weighIn('2026-12-06', 85)] }),
    );

    day(element, 'Sunday 6 December, rest, 0 of 3 done').click();
    await fixture.whenStable();
    getButtonByLabel(element, 'Rest day, Tap once you’ve taken it easy').click();

    expect(store.toggleRest).toHaveBeenCalledExactlyOnceWith('2026-12-06');
  });

  it("sets the runs' distances from the plan, a week at a time, and saves them together", async () => {
    const { fixture, element, store, toasts } = await setup(
      aQuest({ runWeeks: [aRunWeek('2026-12-07', 5, 6, 10)] }),
    );
    expect(getByText(element, '3 lifts · 3 runs, 21 km · 1 rest')).toBeTruthy();

    getButton(element, 'Run distances').click();
    await fixture.whenStable();
    getButtonByLabel(document.body, 'Longer run on Sat 12 Dec').click();
    await fixture.whenStable();
    getButtonByLabel(document.body, 'Next week').click();
    await fixture.whenStable();
    expect(getByText(document.body, 'Same as last week until you change it')).toBeTruthy();
    getButtonByLabel(document.body, 'Shorter run on Tue 15 Dec').click();
    await fixture.whenStable();
    getButton(document.body, 'Save').click();
    await fixture.whenStable();

    expect(store.setRunWeek.mock.calls).toEqual([
      ['2026-12-07', [5, 6, 10.5]],
      ['2026-12-14', [4.5, 6, 10.5]],
    ]);
    expect(toasts.show).toHaveBeenCalledWith('Run distances saved', 'success');
  });
});
