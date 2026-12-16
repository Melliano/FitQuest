import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { createToastServiceMock, provideToastServiceMock } from '@core/error/toast.service.mock';
import { createQuestStoreMock, provideQuestStoreMock } from '@core/quest/quest.store.mock';
import { aQuest, day, weighIn } from '../../../testing/builders/quest';
import { getButton, getByText } from '../../../testing/dom';
import { WeightHistoryPage } from './weight-history.page';

function byLabel(root: HTMLElement, label: string): HTMLElement {
  const match = root.querySelector<HTMLElement>(`[aria-label="${label}"]`);
  if (!match) {
    throw new Error(`Nothing labelled "${label}".`);
  }
  return match;
}

/** The sheet this test opened: earlier tests' sheets can still be closing in the page. */
function openSheet(): HTMLElement {
  const sheet = [...document.body.querySelectorAll<HTMLElement>('ion-modal')].at(-1);
  if (!sheet) {
    throw new Error('No sheet is open.');
  }
  return sheet;
}

describe('WeightHistoryPage', () => {
  async function setup() {
    const store = createQuestStoreMock(
      aQuest({ weighIns: [weighIn('2026-11-28', 85.2), weighIn('2026-12-12', 84.4)] }),
    );
    const toasts = createToastServiceMock();
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        provideQuestStoreMock(store),
        provideToastServiceMock(toasts),
      ],
    });
    const fixture = TestBed.createComponent(WeightHistoryPage);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, store, toasts };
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

  it('fixes a recent weigh-in', async () => {
    const { fixture, element, store, toasts } = await setup();

    byLabel(element, 'Saturday 12 December, 84.4 kg, down 0.8, tap to fix').click();
    await fixture.whenStable();
    getButton(openSheet(), 'Save').click();
    await fixture.whenStable();

    expect(store.log).toHaveBeenCalledExactlyOnceWith(
      { kind: 'weigh-in', kg: 84.4 },
      day('2026-12-12'),
    );
    expect(toasts.show).toHaveBeenCalledWith('Weigh-in for Sat 12 Dec saved', 'success');
  });

  it('deletes a recent weigh-in, with Undo', async () => {
    const { fixture, element, store, toasts } = await setup();
    const removed = {
      workouts: [],
      calories: [],
      weighIns: [weighIn('2026-12-12', 84.4)],
      steps: [],
    };
    store.untickMission.mockReturnValue(removed);
    toasts.showUndo.mockResolvedValue('undo');

    byLabel(element, 'Saturday 12 December, 84.4 kg, down 0.8, tap to fix').click();
    await fixture.whenStable();
    getButton(openSheet(), 'Delete this weigh-in').click();
    await fixture.whenStable();

    expect(store.untickMission).toHaveBeenCalledExactlyOnceWith('weigh-in', day('2026-12-12'));
    expect(toasts.showUndo).toHaveBeenCalledWith('Weigh-in for Sat 12 Dec deleted');
    expect(store.restoreUnticked).toHaveBeenCalledExactlyOnceWith(removed);
  });
});
