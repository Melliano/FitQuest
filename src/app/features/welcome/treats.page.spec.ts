import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavController, provideIonicAngular } from '@ionic/angular';
import { toEntryId } from '@core/quest/defaults';
import { getButton, getByText } from '../../../testing/dom';
import {
  createOnboardingStoreMock,
  provideOnboardingStoreMock,
} from './data/onboarding.store.mock';
import { TreatsPage } from './treats.page';

describe('TreatsPage', () => {
  async function setup() {
    const onboarding = createOnboardingStoreMock();
    TestBed.configureTestingModule({
      providers: [provideIonicAngular(), provideRouter([]), provideOnboardingStoreMock(onboarding)],
    });
    const fixture = TestBed.createComponent(TreatsPage);
    const navigate = vi
      .spyOn(TestBed.inject(NavController), 'navigateRoot')
      .mockResolvedValue(true);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, onboarding, navigate };
  }

  it('lists every starter treat, kept', async () => {
    const { element } = await setup();

    expect(getByText(element, '5 kept')).toBeTruthy();
    expect(getByText(element, '2,500 pts')).toBeTruthy();
  });

  it('drops an unticked treat', async () => {
    const { element, onboarding } = await setup();
    const all = onboarding.$draft().treatIds;

    element.querySelector('input[type="checkbox"]')?.dispatchEvent(new Event('change'));

    expect(onboarding.update).toHaveBeenCalledExactlyOnceWith({
      treatIds: all.filter((id) => id !== toEntryId('treat-lie-in')),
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
