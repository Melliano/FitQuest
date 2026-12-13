import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavController, provideIonicAngular } from '@ionic/angular';
import { createQuestStoreMock, provideQuestStoreMock } from '@core/quest/quest.store.mock';
import { getButton } from '../../../testing/dom';
import { WelcomePage } from './welcome.page';

describe('WelcomePage', () => {
  async function setup() {
    const store = createQuestStoreMock();
    TestBed.configureTestingModule({
      providers: [provideIonicAngular(), provideRouter([]), provideQuestStoreMock(store)],
    });
    const fixture = TestBed.createComponent(WelcomePage);
    const navigate = vi
      .spyOn(TestBed.inject(NavController), 'navigateRoot')
      .mockResolvedValue(true);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, store, navigate };
  }

  /** Types into the weight fields, in order: today's weight, then the goal. */
  function type(root: HTMLElement, ...values: readonly string[]): void {
    const inputs = [...root.querySelectorAll<HTMLIonInputElement>('ion-input')];
    values.forEach((value, i) => {
      const input = inputs[i];
      if (!input) {
        throw new Error(`No weight field ${i + 1}.`);
      }
      input.value = value;
      input.dispatchEvent(new CustomEvent('ionInput', { detail: { value } }));
    });
  }

  it('waits for both weights before it can start', async () => {
    const { fixture, element, store } = await setup();

    type(element, '92.4');
    await fixture.whenStable();
    getButton(element, 'Start').click();
    await fixture.whenStable();

    expect(store.setUp).not.toHaveBeenCalled();
  });

  it('sets up with both weights in kg and opens Today', async () => {
    const { fixture, element, store, navigate } = await setup();

    type(element, '92.4', '85');
    await fixture.whenStable();
    getButton(element, 'Start').click();
    await fixture.whenStable();

    expect(store.setUp).toHaveBeenCalledExactlyOnceWith(92.4, 85);
    expect(navigate).toHaveBeenCalledWith('/today');
  });

  it('switches the unit weights are typed in', async () => {
    const { element, store } = await setup();

    getButton(element, 'lb').click();

    expect(store.changeSettings).toHaveBeenCalledExactlyOnceWith({
      units: { bodyWeight: 'lb', lifts: 'kg', distance: 'km' },
    });
  });
});
