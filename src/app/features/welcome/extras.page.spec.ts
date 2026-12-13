import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavController, provideIonicAngular } from '@ionic/angular';
import { getButton } from '../../../testing/dom';
import {
  createOnboardingStoreMock,
  provideOnboardingStoreMock,
} from './data/onboarding.store.mock';
import { ExtrasPage } from './extras.page';

describe('ExtrasPage', () => {
  async function setup() {
    const onboarding = createOnboardingStoreMock();
    TestBed.configureTestingModule({
      providers: [provideIonicAngular(), provideRouter([]), provideOnboardingStoreMock(onboarding)],
    });
    const fixture = TestBed.createComponent(ExtrasPage);
    const navigate = vi
      .spyOn(TestBed.inject(NavController), 'navigateRoot')
      .mockResolvedValue(true);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, onboarding, navigate };
  }

  it('picks units and the look', async () => {
    const { element, onboarding } = await setup();

    getButton(element, 'lb').click();
    getButton(element, 'miles').click();
    getButton(element, 'Dark').click();

    expect(onboarding.update.mock.calls).toEqual([
      [{ liftUnit: 'lb' }],
      [{ distanceUnit: 'mi' }],
      [{ theme: 'dark' }],
    ]);
  });

  it('shows each reminder’s time and changes it', async () => {
    const { element, onboarding } = await setup();
    const time = element.querySelector<HTMLInputElement>('input[aria-label="Calories time"]');
    expect(time?.value).toBe('21:30');

    if (time) {
      time.value = '22:00';
      time.dispatchEvent(new Event('change'));
    }

    expect(onboarding.update).toHaveBeenCalledExactlyOnceWith({
      reminders: {
        ...onboarding.$draft().reminders,
        calories: { on: true, time: '22:00' },
      },
    });
  });

  it('turns a reminder on', async () => {
    const { element, onboarding } = await setup();

    element
      .querySelector('ion-toggle[aria-label="Lift day"]')
      ?.dispatchEvent(new CustomEvent('ionChange', { detail: { checked: true } }));

    expect(onboarding.update).toHaveBeenCalledExactlyOnceWith({
      reminders: { ...onboarding.$draft().reminders, liftDay: { on: true, time: '07:00' } },
    });
  });

  it('saves everything and opens Today', async () => {
    const { fixture, element, onboarding, navigate } = await setup();

    getButton(element, 'Finish').click();
    await fixture.whenStable();

    expect(onboarding.finish).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledWith('/today');
  });

  it('starts over if the weights were never given', async () => {
    const { fixture, element, onboarding, navigate } = await setup();
    onboarding.finish.mockReturnValue(false);

    getButton(element, 'Finish').click();
    await fixture.whenStable();

    expect(navigate).toHaveBeenCalledWith('/welcome');
  });
});
