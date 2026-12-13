import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { createQuestStoreMock, provideQuestStoreMock } from '@core/quest/quest.store.mock';
import { aLift, aQuest, aSet } from '../../../testing/builders/quest';
import { getButton, getByText } from '../../../testing/dom';
import { ExerciseHistoryPage } from './exercise-history.page';

describe('ExerciseHistoryPage', () => {
  async function setup(id = 'exercise-bench-press') {
    const store = createQuestStoreMock(
      aQuest({
        workouts: [
          aLift('2026-10-12', 'chest-triceps', [aSet(65, 8)]),
          aLift('2026-11-30', 'chest-triceps', [aSet(70, 8)]),
          aLift('2026-12-07', 'chest-triceps', [aSet(72.5, 8)]),
        ],
      }),
    );
    TestBed.configureTestingModule({
      providers: [provideIonicAngular(), provideRouter([]), provideQuestStoreMock(store)],
    });
    const fixture = TestBed.createComponent(ExerciseHistoryPage);
    fixture.componentRef.setInput('id', id);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  it('shows the best, the trend and a chart', async () => {
    const { element } = await setup();

    expect(getByText(element, '91.8 kg')).toBeTruthy();
    expect(getByText(element, '▲ 9.5 kg in 8 weeks')).toBeTruthy();
    expect(element.querySelector('svg[aria-label="Estimated 1-rep max by session"]')).toBeTruthy();
  });

  it('changes the chart range', async () => {
    const { fixture, element } = await setup();

    getButton(element, 'All').click();
    await fixture.whenStable();

    expect(getByText(element, '▲ 9.5 kg since 12 Oct')).toBeTruthy();
  });

  it('says when the exercise is not on the list', async () => {
    const { element } = await setup('exercise-nope');

    expect(getByText(element, "This exercise isn't on your list.")).toBeTruthy();
  });
});
