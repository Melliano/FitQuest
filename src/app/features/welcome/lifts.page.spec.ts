import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavController, provideIonicAngular } from '@ionic/angular';
import { emptyQuest, toEntryId } from '@core/quest/defaults';
import { EXERCISE_LIBRARY } from '@core/quest/exercise-library';
import { getButton, getByText, typeInto } from '../../../testing/dom';
import {
  createOnboardingStoreMock,
  provideOnboardingStoreMock,
} from './data/onboarding.store.mock';
import { presetPlan } from './data/plan.mappers';
import { startDraft } from './data/welcome.mappers';
import { LiftsPage } from './lifts.page';

describe('LiftsPage', () => {
  async function setup(draft = startDraft(emptyQuest())) {
    const onboarding = createOnboardingStoreMock(draft);
    TestBed.configureTestingModule({
      providers: [provideIonicAngular(), provideRouter([]), provideOnboardingStoreMock(onboarding)],
    });
    const fixture = TestBed.createComponent(LiftsPage);
    const navigate = vi
      .spyOn(TestBed.inject(NavController), 'navigateForward')
      .mockResolvedValue(true);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, onboarding, navigate };
  }

  it('lists the library for each lift day, with the starter exercises ticked', async () => {
    const { element } = await setup();

    expect(getByText(element, 'Chest & triceps')).toBeTruthy();
    expect(getByText(element, 'Mon · 4 picked')).toBeTruthy();
    const boxes = [...element.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
    expect(boxes).toHaveLength(12 + EXERCISE_LIBRARY.length);
    expect(boxes.filter((b) => b.checked)).toHaveLength(12);
    expect(getByText(element, 'Pull-up')).toBeTruthy();
  });

  it('adds an exercise of your own to that day', async () => {
    const { fixture, element, onboarding } = await setup();
    const back = element.querySelector<HTMLElement>('section[aria-label="Back & biceps"]');
    if (!back) {
      throw new Error('No Back & biceps group');
    }

    getButton(back, '+ Add your own').click();
    await fixture.whenStable();
    typeInto(back, 'Rack pull');
    getButton(back, 'Barbell').click();
    await fixture.whenStable();
    getButton(back, 'Add').click();

    expect(onboarding.addExercise).toHaveBeenCalledExactlyOnceWith(
      'Rack pull',
      'back-biceps',
      'barbell',
    );
  });

  it('unticks an exercise', async () => {
    const { element, onboarding } = await setup();
    const all = onboarding.$draft().exerciseIds;

    element.querySelector('input[type="checkbox"]')?.dispatchEvent(new Event('change'));

    expect(onboarding.update).toHaveBeenCalledExactlyOnceWith({
      exerciseIds: all.filter((id) => id !== toEntryId('exercise-bench-press')),
    });
  });

  it('says so when the week has no lift days', async () => {
    const draft = startDraft(emptyQuest());
    const { element } = await setup({ ...draft, plan: presetPlan('runs-only') ?? draft.plan });

    expect(
      getByText(element, 'Your week has no lift days, so there’s nothing to pick here.'),
    ).toBeTruthy();
  });

  it('goes on to the treats', async () => {
    const { fixture, element, navigate } = await setup();

    getButton(element, 'Next').click();
    await fixture.whenStable();

    expect(navigate).toHaveBeenCalledWith('/welcome/treats');
  });
});
