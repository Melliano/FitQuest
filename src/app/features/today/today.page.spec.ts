import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { createToastServiceMock, provideToastServiceMock } from '@core/error/toast.service.mock';
import { createClockServiceMock, provideClockServiceMock } from '@core/platform/clock.service.mock';
import { createQuestStoreMock, provideQuestStoreMock } from '@core/quest/quest.store.mock';
import {
  createStorageServiceMock,
  provideStorageServiceMock,
} from '@core/platform/storage.service.mock';
import {
  createFeedbackServiceMock,
  provideFeedbackServiceMock,
} from '@core/feedback/feedback.service.mock';
import type { QuestData } from '@core/models/quest.models';
import {
  aQuest,
  aRun,
  day as isoDay,
  calories,
  weighIn,
  planDay,
} from '../../../testing/builders/quest';
import { Hold } from '@shared/ui/hold';
import { getButton, getByText } from '../../../testing/dom';
import { TodayPage } from './today.page';

describe('TodayPage', () => {
  async function setup(
    data: QuestData = aQuest({ workouts: [aRun('2026-12-12', 5.2)] }),
    today = '2026-12-12',
  ) {
    const clock = createClockServiceMock(isoDay(today));
    const store = createQuestStoreMock(data, today);
    const toasts = createToastServiceMock();
    const feedback = createFeedbackServiceMock();
    const storage = createStorageServiceMock();
    TestBed.configureTestingModule({
      providers: [
        provideStorageServiceMock(storage),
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
      storage,
    };
  }

  it("shows today's missions and the points balance from the store", async () => {
    const { element } = await setup();

    expect(getByText(element, 'Run · 5.2 km')).toBeTruthy();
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

    const run = element.querySelector<HTMLElement>('button[aria-label^="Untick Run"]');
    run?.click();
    await fixture.whenStable();

    expect(store.untickMission).toHaveBeenCalledExactlyOnceWith('session-0', '2026-12-12');
    expect(toasts.showUndo).toHaveBeenCalledWith('Run · 5.2 km unticked');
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

  it('swaps a day tapped with another from its sheet, with Undo', async () => {
    const { fixture, element, store, toasts } = await setup(aQuest());
    toasts.showUndo.mockResolvedValue('undo');
    const before = store.$data().settings.plan;

    day(element, 'Saturday, run, today').click();
    await fixture.whenStable();
    getButton(sheet('app-plan-day'), 'Sun · Rest').click();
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
    expect(
      getByText(element, 'Tap a day to change it, or hold and drag it onto another to swap them.'),
    ).toBeTruthy();
  });

  it('nudges about a missed day and shows its missions to catch up, then goes back to today', async () => {
    const { fixture, element } = await setup(aQuest({ weighIns: [weighIn('2026-12-11', 85)] }));

    expect(getByText(element, 'Forgot to tick yesterday?')).toBeTruthy();
    element.querySelector<HTMLElement>('button.catch-up-open')?.click();
    await fixture.whenStable();

    expect(getByText(element, "Friday's missions")).toBeTruthy();
    expect(getByText(element, 'Catching up Fri 11 Dec · yesterday')).toBeTruthy();
    expect(getByText(element, 'Clear all 3 on Friday')).toBeTruthy();
    expect(element.querySelector('app-week-plan')).toBeNull();

    getButton(element, 'Today').click();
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

  /** The sheet open now: one from an earlier test can still be leaving the page. */
  function sheet(selector: string): HTMLElement {
    const found = [...document.querySelectorAll<HTMLElement>(selector)].at(-1);
    if (!found) {
      throw new Error(`No ${selector} open.`);
    }
    return found;
  }

  function pickActivity(name: string, selector = 'app-activity-sheet'): void {
    const choice = getByText(sheet(selector), name).closest('button');
    if (!choice) {
      throw new Error(`No activity "${name}".`);
    }
    choice.click();
  }

  /** The session sheet finishes closing, as Ionic says once its animation is done. */
  function sessionSheetGone(): void {
    const modal = [...document.querySelectorAll('ion-modal')].find((m) =>
      m.querySelector('app-activity-sheet'),
    );
    if (!modal) {
      throw new Error('No session sheet.');
    }
    modal.dispatchEvent(new CustomEvent('didDismiss'));
  }

  it('adds a session by picking an activity, which opens Log on it once the sheet has gone', async () => {
    const { fixture, element } = await setup(aQuest(), '2026-12-18');
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    getButton(element, 'Add a session').click();
    await fixture.whenStable();
    expect(getByText(document.body, 'Fri 18 Dec · 2 sessions a day earn points')).toBeTruthy();
    pickActivity('Yoga');
    await fixture.whenStable();
    // Going to Log while the sheet was still closing left it stuck over Log.
    expect(navigate).not.toHaveBeenCalled();
    sessionSheetGone();
    await fixture.whenStable();

    expect(navigate).toHaveBeenCalledExactlyOnceWith(['/today/log'], {
      queryParams: { activity: 'yoga' },
    });
  });

  it('swaps a planned session still open for something else when it is held', async () => {
    const { fixture, element } = await setup(aQuest(), '2026-12-18');
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const holdables = fixture.debugElement.queryAll(By.directive(Hold));

    expect(element.textContent).not.toContain('Swap one');
    expect(getByText(element, 'Did something else? Hold a session to swap it.')).toBeTruthy();
    expect(holdables.filter((h) => h.injector.get(Hold).enabled())).toHaveLength(1);
    holdables
      .find((h) => h.injector.get(Hold).enabled())
      ?.injector.get(Hold)
      .held.emit();
    await fixture.whenStable();
    expect(getByText(document.body, 'Instead of your shoulders & legs')).toBeTruthy();
    pickActivity('Swim');
    await fixture.whenStable();
    sessionSheetGone();
    await fixture.whenStable();

    expect(navigate).toHaveBeenCalledExactlyOnceWith(['/today/log'], {
      queryParams: { activity: 'swim' },
    });
  });

  it('keeps adding and swapping off days scored before sessions were flexible', async () => {
    const { element } = await setup(aQuest());

    expect(element.textContent).not.toContain('Add a session');
  });

  it('adds a session to a day of the plan, sets its time and saves it', async () => {
    const { fixture, element, store } = await setup(aQuest());
    const before = store.$data().settings.plan;

    day(element, 'Saturday, run, today').click();
    await fixture.whenStable();
    getButton(sheet('app-plan-day'), 'Add a session').click();
    await fixture.whenStable();
    pickActivity('Yoga', 'app-plan-day');
    await fixture.whenStable();
    getButtonByLabel(sheet('app-plan-day'), 'More Yoga').click();
    await fixture.whenStable();
    expect(getByText(sheet('app-plan-day'), '35 min')).toBeTruthy();
    getButton(sheet('app-plan-day'), 'Save').click();
    await fixture.whenStable();

    expect(store.changePlan).toHaveBeenCalledExactlyOnceWith({
      ...before,
      sat: [{ activity: 'run' }, { activity: 'yoga', amount: 35 }],
    });
  });

  it('makes a day a rest day, and drops the change on Cancel', async () => {
    const { fixture, element, store } = await setup(aQuest());

    day(element, 'Saturday, run, today').click();
    await fixture.whenStable();
    getButton(sheet('app-plan-day'), 'Make it a rest day').click();
    await fixture.whenStable();
    expect(getByText(sheet('app-plan-day'), 'Rest day. Add a session to train.')).toBeTruthy();
    getButton(sheet('app-plan-day'), 'Cancel').click();
    await fixture.whenStable();

    expect(store.changePlan).not.toHaveBeenCalled();
  });

  it('hides the catch-up card until tomorrow when it is closed', async () => {
    const { fixture, element, storage } = await setup(
      aQuest({ weighIns: [weighIn('2026-12-11', 85)] }),
    );

    getButtonByLabel(element, 'Hide until tomorrow').click();
    await fixture.whenStable();

    expect(element.textContent).not.toContain('Forgot to tick');
    expect(storage.write).toHaveBeenCalledWith('fitquest-catch-up-dismissed', {
      day: '2026-12-12',
    });
  });
});
