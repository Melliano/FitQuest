import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { createToastServiceMock, provideToastServiceMock } from '@core/error/toast.service.mock';
import {
  createFeedbackServiceMock,
  provideFeedbackServiceMock,
} from '@core/feedback/feedback.service.mock';
import { provideClockServiceMock } from '@core/platform/clock.service.mock';
import { createQuestStoreMock, provideQuestStoreMock } from '@core/quest/quest.store.mock';
import { aQuest, calories } from '../../../testing/builders/quest';
import { getButton, getByText } from '../../../testing/dom';
import { CaloriesPage } from './calories.page';

describe('CaloriesPage', () => {
  async function setup(day?: string) {
    const store = createQuestStoreMock(aQuest({ calories: [calories('2026-12-11', 1600)] }));
    store.log.mockReturnValue({ lines: [], total: 40 });
    const toasts = createToastServiceMock();
    const feedback = createFeedbackServiceMock();
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        provideClockServiceMock(),
        provideQuestStoreMock(store),
        provideToastServiceMock(toasts),
        provideFeedbackServiceMock(feedback),
      ],
    });
    const fixture = TestBed.createComponent(CaloriesPage);
    if (day !== undefined) {
      fixture.componentRef.setInput('day', day);
    }
    fixture.componentInstance.ionViewWillEnter();
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, store, toasts, feedback };
  }

  it('jumps to the first missed day and saves it for that day', async () => {
    const { fixture, element, store, toasts } = await setup();

    getButton(element, '6 days not logged').click();
    await fixture.whenStable();
    expect(getByText(element, "Sat 5 Dec's total from your food app")).toBeTruthy();

    const input = element.querySelector<HTMLIonInputElement>('ion-input');
    if (!input) {
      throw new Error('No calorie input.');
    }
    input.value = '1700';
    input.dispatchEvent(new CustomEvent('ionInput', { detail: { value: '1700' } }));
    getButton(element, 'Update').click();
    await fixture.whenStable();

    expect(store.log).toHaveBeenCalledExactlyOnceWith(
      { kind: 'calories', kcal: 1700 },
      '2026-12-05',
    );
    expect(toasts.show).toHaveBeenCalledWith('Sat 5 Dec saved · +40 pts', 'success');
  });

  it("fills the input with the picked day's total", async () => {
    const { fixture, element } = await setup();

    element
      .querySelector<HTMLElement>('button[aria-label="Friday 11 December, 1,600 kcal"]')
      ?.click();
    await fixture.whenStable();

    expect(element.querySelector<HTMLIonInputElement>('ion-input')?.value).toBe(1600);
  });

  it('opens on the day a mission on Today asks for', async () => {
    const { element } = await setup('2026-12-11');

    expect(getByText(element, "Fri 11 Dec's total from your food app")).toBeTruthy();
    expect(element.querySelector<HTMLIonInputElement>('ion-input')?.value).toBe(1600);
  });
});
