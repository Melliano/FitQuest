import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavController, provideIonicAngular } from '@ionic/angular';
import { getButton } from '../../../testing/dom';
import {
  createOnboardingStoreMock,
  provideOnboardingStoreMock,
} from './data/onboarding.store.mock';
import { presetPlan } from './data/plan.mappers';
import { PlanPage } from './plan.page';

describe('PlanPage', () => {
  /** A day row, found by the name a screen reader reads out. */
  function dayRow(root: HTMLElement, name: string): HTMLElement {
    const row = root.querySelector<HTMLElement>(`button[aria-label="${name}"]`);
    if (!row) {
      throw new Error(`No day row "${name}".`);
    }
    return row;
  }

  async function setup() {
    const onboarding = createOnboardingStoreMock();
    TestBed.configureTestingModule({
      providers: [provideIonicAngular(), provideRouter([]), provideOnboardingStoreMock(onboarding)],
    });
    const fixture = TestBed.createComponent(PlanPage);
    const navigate = vi
      .spyOn(TestBed.inject(NavController), 'navigateForward')
      .mockResolvedValue(true);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, onboarding, navigate };
  }

  it('shows the starting week with its preset picked', async () => {
    const { element } = await setup();

    expect(getButton(element, '3 lifts · 3 runs').getAttribute('aria-pressed')).toBe('true');
    expect(dayRow(element, 'Mon, Chest & triceps')).toBeTruthy();
    expect(dayRow(element, 'Sun, Rest')).toBeTruthy();
  });

  it('swaps in a preset', async () => {
    const { element, onboarding } = await setup();

    getButton(element, 'Runs only').click();

    expect(onboarding.update).toHaveBeenCalledExactlyOnceWith({ plan: presetPlan('runs-only') });
  });

  it('moves a tapped day on to the next session', async () => {
    const { element, onboarding } = await setup();

    dayRow(element, 'Sat, Run').click();

    expect(onboarding.update).toHaveBeenCalledExactlyOnceWith({
      plan: { ...onboarding.$draft().plan, sat: 'rest' },
    });
  });

  it('goes on to the lifts', async () => {
    const { fixture, element, navigate } = await setup();

    getButton(element, 'Next').click();
    await fixture.whenStable();

    expect(navigate).toHaveBeenCalledWith('/welcome/lifts');
  });
});
