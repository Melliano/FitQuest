import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { createToastServiceMock, provideToastServiceMock } from '@core/error/toast.service.mock';
import {
  createFeedbackServiceMock,
  provideFeedbackServiceMock,
} from '@core/feedback/feedback.service.mock';
import { toEntryId } from '@core/quest/defaults';
import { createQuestStoreMock, provideQuestStoreMock } from '@core/quest/quest.store.mock';
import { aQuest } from '../../../testing/builders/quest';
import { getButton, getByText } from '../../../testing/dom';
import { RewardsPage } from './rewards.page';

function addButton(root: HTMLElement): HTMLElement {
  const button = root.querySelector<HTMLElement>('[aria-label="Add a treat"]');
  if (!button) {
    throw new Error('No Add a treat button.');
  }
  return button;
}

describe('RewardsPage', () => {
  const cinema = { id: toEntryId('cinema'), title: 'Cinema night', cost: 3000 };

  async function setup() {
    const store = createQuestStoreMock(aQuest({ treats: [cinema] }));
    const toasts = createToastServiceMock();
    const feedback = createFeedbackServiceMock();
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        provideQuestStoreMock(store),
        provideToastServiceMock(toasts),
        provideFeedbackServiceMock(feedback),
      ],
    });
    const fixture = TestBed.createComponent(RewardsPage);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, store, toasts, feedback };
  }

  it('lists the treats', async () => {
    const { element } = await setup();

    expect(getByText(element, 'Cinema night')).toBeTruthy();
  });

  it('opens a treat to change its price', async () => {
    const { fixture, element, store, toasts } = await setup();

    getButton(element, 'Cinema night 3,000 pts to go').click();
    await fixture.whenStable();
    getButton(document.body, 'Save').click();
    await fixture.whenStable();

    expect(store.updateTreat).toHaveBeenCalledExactlyOnceWith(cinema.id, {
      title: 'Cinema night',
      cost: 3000,
    });
    expect(toasts.show).toHaveBeenCalledWith('Treat saved', 'success');
  });

  it('deletes a treat from its sheet and puts it back on Undo', async () => {
    const { fixture, element, store, toasts } = await setup();
    toasts.showUndo.mockResolvedValue('undo');

    getButton(element, 'Cinema night 3,000 pts to go').click();
    await fixture.whenStable();
    getButton(document.body, 'Delete treat').click();
    await fixture.whenStable();

    expect(store.removeTreat).toHaveBeenCalledExactlyOnceWith(cinema.id);
    expect(toasts.showUndo).toHaveBeenCalledWith('Cinema night deleted');
    expect(store.restoreTreat).toHaveBeenCalledExactlyOnceWith(cinema);
  });

  it('does not save a treat with no name', async () => {
    const { fixture, element, store } = await setup();

    addButton(element).click();
    await fixture.whenStable();
    getButton(document.body, 'Save').click();
    await fixture.whenStable();

    expect(store.addTreat).not.toHaveBeenCalled();
  });
});
