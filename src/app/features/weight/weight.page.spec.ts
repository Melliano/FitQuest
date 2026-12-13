import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { createToastServiceMock, provideToastServiceMock } from '@core/error/toast.service.mock';
import {
  createFeedbackServiceMock,
  provideFeedbackServiceMock,
} from '@core/feedback/feedback.service.mock';
import { createQuestStoreMock, provideQuestStoreMock } from '@core/quest/quest.store.mock';
import { aQuest, weighIn } from '../../../testing/builders/quest';
import { getButton, getByText } from '../../../testing/dom';
import { WeightPage } from './weight.page';

describe('WeightPage', () => {
  async function setup() {
    const store = createQuestStoreMock(
      aQuest({ weighIns: [weighIn('2026-12-05', 85), weighIn('2026-12-12', 84.4)] }),
    );
    store.log.mockReturnValue({ lines: [], total: 20 });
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
    const fixture = TestBed.createComponent(WeightPage);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, store, toasts, feedback };
  }

  it('shows the trend weight and the goal line', async () => {
    const { element } = await setup();

    expect(getByText(element, '84.4 kg')).toBeTruthy();
    expect(getByText(element, 'Goal 80.0 kg')).toBeTruthy();
  });

  it('weighs in from the last weight and says what it earned', async () => {
    const { fixture, element, store, toasts, feedback } = await setup();

    getButton(element, '+ Weigh in').click();
    await fixture.whenStable();
    getButton(document.body, 'Save weigh-in').click();
    await fixture.whenStable();

    expect(store.log).toHaveBeenCalledExactlyOnceWith({ kind: 'weigh-in', kg: 84.4 });
    expect(toasts.show).toHaveBeenCalledWith(expect.stringMatching(/ · \+20 pts$/u), 'success');
    expect(feedback.give).toHaveBeenCalledExactlyOnceWith('earn');
  });
});
