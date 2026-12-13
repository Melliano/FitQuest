import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavController, provideIonicAngular } from '@ionic/angular';
import { emptyQuest } from '@core/quest/defaults';
import { getButton, getByText } from '../../../testing/dom';
import {
  createOnboardingStoreMock,
  provideOnboardingStoreMock,
} from './data/onboarding.store.mock';
import { startDraft } from './data/welcome.mappers';
import { ReadyPage } from './ready.page';

describe('ReadyPage', () => {
  async function setup() {
    const onboarding = createOnboardingStoreMock({
      ...startDraft(emptyQuest()),
      weights: { currentKg: 92.4, goalKg: 85 },
    });
    TestBed.configureTestingModule({
      providers: [provideIonicAngular(), provideRouter([]), provideOnboardingStoreMock(onboarding)],
    });
    const fixture = TestBed.createComponent(ReadyPage);
    const nav = TestBed.inject(NavController);
    const root = vi.spyOn(nav, 'navigateRoot').mockResolvedValue(true);
    const back = vi.spyOn(nav, 'navigateBack').mockResolvedValue(true);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, onboarding, root, back };
  }

  it('sums up the answers', async () => {
    const { element } = await setup();

    expect(getByText(element, '1,750 kcal a day')).toBeTruthy();
    expect(getByText(element, '3 lifts · 3 runs · 1 rest')).toBeTruthy();
  });

  it('goes back to a step to change it', async () => {
    const { fixture, element, back } = await setup();

    element.querySelector<HTMLElement>('button[aria-label^="Week,"]')?.click();
    await fixture.whenStable();

    expect(back).toHaveBeenCalledWith('/welcome/plan');
  });

  it('saves everything and opens Today', async () => {
    const { fixture, element, onboarding, root } = await setup();

    getButton(element, 'Start my first day').click();
    await fixture.whenStable();

    expect(onboarding.finish).toHaveBeenCalledOnce();
    expect(root).toHaveBeenCalledWith('/today');
  });

  it('starts over if the weights were never given', async () => {
    const { fixture, element, onboarding, root } = await setup();
    onboarding.finish.mockReturnValue(false);

    getButton(element, 'Start my first day').click();
    await fixture.whenStable();

    expect(root).toHaveBeenCalledWith('/welcome');
  });
});
