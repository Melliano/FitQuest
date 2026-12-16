import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavController, provideIonicAngular } from '@ionic/angular';
import { getByText } from '../../../testing/dom';
import { planDay } from '../../../testing/builders/quest';
import {
  createOnboardingStoreMock,
  provideOnboardingStoreMock,
} from './data/onboarding.store.mock';
import { suggestWeek } from './data/enjoy.mappers';
import { EnjoyPage } from './enjoy.page';

describe('EnjoyPage', () => {
  async function setup() {
    const onboarding = createOnboardingStoreMock();
    TestBed.configureTestingModule({
      providers: [provideIonicAngular(), provideRouter([]), provideOnboardingStoreMock(onboarding)],
    });
    const fixture = TestBed.createComponent(EnjoyPage);
    const navigate = vi
      .spyOn(TestBed.inject(NavController), 'navigateForward')
      .mockResolvedValue(true);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, onboarding, navigate };
  }

  it('shows the picks, daily steps and the suggested week', async () => {
    const { element } = await setup();

    expect(getByText(element, '2 picked')).toBeTruthy();
    expect(getByText(element, '10,000 a day · +30 when you hit it')).toBeTruthy();
    expect(element.textContent).toContain('Suggested week: 3 lifts · 3 runs · 1 rest.');
  });

  it('builds the week again when an activity is ticked', async () => {
    const { element, onboarding } = await setup();

    getByText(element, 'Yoga').closest('label')?.querySelector('input')?.click();

    expect(onboarding.update).toHaveBeenCalledExactlyOnceWith({
      enjoy: ['lifting', 'run', 'yoga'],
      plan: suggestWeek(['lifting', 'run', 'yoga']),
    });
    expect(suggestWeek(['lifting', 'run', 'yoga']).tue).toEqual(planDay('run', 'yoga'));
  });

  it('turns daily steps off', async () => {
    const { element, onboarding } = await setup();

    element
      .querySelector('ion-toggle')
      ?.dispatchEvent(new CustomEvent('ionChange', { detail: { checked: false } }));

    expect(onboarding.update).toHaveBeenCalledExactlyOnceWith({
      steps: { on: false, target: 10000 },
    });
  });
});
