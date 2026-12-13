import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavController, provideIonicAngular } from '@ionic/angular';
import { emptyQuest, toEntryId } from '@core/quest/defaults';
import { getButton, getByText } from '../../../testing/dom';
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
      .spyOn(TestBed.inject(NavController), 'navigateRoot')
      .mockResolvedValue(true);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, onboarding, navigate };
  }

  it('lists the starter exercises for each lift day, all ticked', async () => {
    const { element } = await setup();

    expect(getByText(element, 'Chest & triceps')).toBeTruthy();
    expect(getByText(element, 'Mon · 4 picked')).toBeTruthy();
    const boxes = element.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
    expect(boxes).toHaveLength(12);
    expect([...boxes].every((b) => b.checked)).toBe(true);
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
