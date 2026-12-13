import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavController, provideIonicAngular } from '@ionic/angular';
import { createToastServiceMock, provideToastServiceMock } from '@core/error/toast.service.mock';
import { createQuestStoreMock, provideQuestStoreMock } from '@core/quest/quest.store.mock';
import { getButton } from '../../../testing/dom';
import { ExerciseFormPage } from './exercise-form.page';

describe('ExerciseFormPage', () => {
  async function setup(id?: string) {
    const store = createQuestStoreMock();
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        provideQuestStoreMock(store),
        provideToastServiceMock(createToastServiceMock()),
      ],
    });
    const fixture = TestBed.createComponent(ExerciseFormPage);
    if (id !== undefined) {
      fixture.componentRef.setInput('id', id);
    }
    const navigate = vi
      .spyOn(TestBed.inject(NavController), 'navigateBack')
      .mockResolvedValue(true);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, store, navigate };
  }

  it('changes an exercise and goes back to My lifts', async () => {
    const { fixture, element, store, navigate } = await setup('exercise-dips');

    getButton(element, 'Back & biceps').click();
    await fixture.whenStable();
    getButton(element, 'Save').click();
    await fixture.whenStable();

    expect(store.updateExercise).toHaveBeenCalledExactlyOnceWith(
      'exercise-dips',
      expect.objectContaining({ name: 'Dips', sessions: ['chest-triceps', 'back-biceps'] }),
    );
    expect(navigate).toHaveBeenCalledWith('/goals/lifts');
  });

  it('archives an exercise', async () => {
    const { fixture, element, store } = await setup('exercise-dips');

    getButton(element, 'Archive exercise').click();
    await fixture.whenStable();

    expect(store.archiveExercise).toHaveBeenCalledExactlyOnceWith('exercise-dips');
  });

  it('switches to reps only for bodyweight', async () => {
    const { fixture, element } = await setup();

    getButton(element, 'Bodyweight').click();
    await fixture.whenStable();

    expect(getButton(element, 'Reps only').getAttribute('aria-pressed')).toBe('true');
  });
});
