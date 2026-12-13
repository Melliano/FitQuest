import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavController, provideIonicAngular } from '@ionic/angular';
import { createToastServiceMock, provideToastServiceMock } from '@core/error/toast.service.mock';
import { createQuestStoreMock, provideQuestStoreMock } from '@core/quest/quest.store.mock';
import { getButton, getByText } from '../../../testing/dom';
import { WeightGoalPage } from './weight-goal.page';

describe('WeightGoalPage', () => {
  async function setup() {
    const store = createQuestStoreMock();
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        provideQuestStoreMock(store),
        provideToastServiceMock(createToastServiceMock()),
      ],
    });
    const fixture = TestBed.createComponent(WeightGoalPage);
    const navigate = vi
      .spyOn(TestBed.inject(NavController), 'navigateBack')
      .mockResolvedValue(true);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, store, navigate };
  }

  it('shows what the saved pace means', async () => {
    const { element } = await setup();

    expect(getByText(element, 'At 0.5 kg a week')).toBeTruthy();
  });

  it('saves a new pace and goes back to Weight', async () => {
    const { fixture, element, store, navigate } = await setup();

    getButton(element, '0.25 kg · Steady').click();
    await fixture.whenStable();
    getButton(element, 'Save goal').click();
    await fixture.whenStable();

    expect(store.changeSettings).toHaveBeenCalledExactlyOnceWith({
      goalWeightKg: 80,
      weightGoalAim: { by: 'pace', kgPerWeek: 0.25 },
    });
    expect(navigate).toHaveBeenCalledWith('/goals/weight');
  });
});
