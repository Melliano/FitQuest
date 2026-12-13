import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavController, provideIonicAngular } from '@ionic/angular';
import { getButton, typeInto } from '../../../testing/dom';
import {
  createOnboardingStoreMock,
  provideOnboardingStoreMock,
} from './data/onboarding.store.mock';
import { WelcomePage } from './welcome.page';

describe('WelcomePage', () => {
  async function setup() {
    const onboarding = createOnboardingStoreMock();
    TestBed.configureTestingModule({
      providers: [provideIonicAngular(), provideRouter([]), provideOnboardingStoreMock(onboarding)],
    });
    const fixture = TestBed.createComponent(WelcomePage);
    const navigate = vi
      .spyOn(TestBed.inject(NavController), 'navigateForward')
      .mockResolvedValue(true);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, onboarding, navigate };
  }

  it('waits for both weights before going on', async () => {
    const { fixture, element, onboarding } = await setup();

    typeInto(element, '92.4');
    await fixture.whenStable();
    getButton(element, 'Next').click();
    await fixture.whenStable();

    expect(onboarding.update).not.toHaveBeenCalled();
  });

  it('keeps both weights in kg and goes on to the pace', async () => {
    const { fixture, element, onboarding, navigate } = await setup();

    typeInto(element, '92.4', '85');
    await fixture.whenStable();
    getButton(element, 'Next').click();
    await fixture.whenStable();

    expect(onboarding.update).toHaveBeenCalledExactlyOnceWith({
      weights: { currentKg: 92.4, goalKg: 85 },
    });
    expect(navigate).toHaveBeenCalledWith('/welcome/pace');
  });

  it('switches the unit weights are typed in', async () => {
    const { element, onboarding } = await setup();

    getButton(element, 'lb').click();

    expect(onboarding.update).toHaveBeenCalledExactlyOnceWith({ bodyWeightUnit: 'lb' });
  });
});
