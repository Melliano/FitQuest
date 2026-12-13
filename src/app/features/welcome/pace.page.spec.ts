import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavController, provideIonicAngular } from '@ionic/angular';
import { emptyQuest } from '@core/quest/defaults';
import { createClockServiceMock, provideClockServiceMock } from '@core/platform/clock.service.mock';
import { getButton, getByText } from '../../../testing/dom';
import {
  createOnboardingStoreMock,
  provideOnboardingStoreMock,
} from './data/onboarding.store.mock';
import { startDraft } from './data/welcome.mappers';
import { PacePage } from './pace.page';

describe('PacePage', () => {
  async function setup() {
    const onboarding = createOnboardingStoreMock({
      ...startDraft(emptyQuest().settings),
      weights: { currentKg: 92.4, goalKg: 85 },
    });
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        provideClockServiceMock(createClockServiceMock()),
        provideOnboardingStoreMock(onboarding),
      ],
    });
    const fixture = TestBed.createComponent(PacePage);
    const navigate = vi
      .spyOn(TestBed.inject(NavController), 'navigateForward')
      .mockResolvedValue(true);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, onboarding, navigate };
  }

  it('says what the pace means', async () => {
    const { element } = await setup();

    expect(getByText(element, 'At 0.5 kg a week')).toBeTruthy();
  });

  it('picks a pace', async () => {
    const { element, onboarding } = await setup();

    getButton(element, '0.25 kg · Steady').click();

    expect(onboarding.update).toHaveBeenCalledExactlyOnceWith({
      weightGoalAim: { by: 'pace', kgPerWeek: 0.25 },
    });
  });

  it('skips to the calorie goal, keeping the pace', async () => {
    const { fixture, element, onboarding, navigate } = await setup();

    getButton(element, 'Skip').click();
    await fixture.whenStable();

    expect(onboarding.update).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith('/welcome/calories');
  });
});
