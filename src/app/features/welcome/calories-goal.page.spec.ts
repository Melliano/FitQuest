import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavController, provideIonicAngular } from '@ionic/angular';
import { getButton, typeInto } from '../../../testing/dom';
import { CaloriesGoalPage } from './calories-goal.page';
import {
  createOnboardingStoreMock,
  provideOnboardingStoreMock,
} from './data/onboarding.store.mock';

describe('CaloriesGoalPage', () => {
  async function setup() {
    const onboarding = createOnboardingStoreMock();
    TestBed.configureTestingModule({
      providers: [provideIonicAngular(), provideRouter([]), provideOnboardingStoreMock(onboarding)],
    });
    const fixture = TestBed.createComponent(CaloriesGoalPage);
    const navigate = vi
      .spyOn(TestBed.inject(NavController), 'navigateForward')
      .mockResolvedValue(true);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, onboarding, navigate };
  }

  it('keeps a picked goal and moves on to what they enjoy', async () => {
    const { fixture, element, onboarding, navigate } = await setup();

    getButton(element, '2,000').click();
    await fixture.whenStable();
    getButton(element, 'Next').click();
    await fixture.whenStable();

    expect(onboarding.update).toHaveBeenCalledExactlyOnceWith({ calorieGoal: 2000 });
    expect(navigate).toHaveBeenCalledWith('/welcome/enjoy');
  });

  it('takes a typed goal', async () => {
    const { fixture, element, onboarding } = await setup();

    typeInto(element, '1840');
    await fixture.whenStable();
    getButton(element, 'Next').click();
    await fixture.whenStable();

    expect(onboarding.update).toHaveBeenCalledExactlyOnceWith({ calorieGoal: 1840 });
  });
});
