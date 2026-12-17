import { TestBed } from '@angular/core/testing';
import { createQuestStoreMock, provideQuestStoreMock } from '@core/quest/quest.store.mock';
import { emptyQuest } from '@core/quest/defaults';
import { EXERCISE_LIBRARY } from '@core/quest/exercise-library';
import { createClockServiceMock, provideClockServiceMock } from '@core/platform/clock.service.mock';
import {
  createWhatsNewServiceMock,
  provideWhatsNewServiceMock,
} from '@core/whats-new/whats-new.service.mock';
import { OnboardingStore } from './onboarding.store';

describe('OnboardingStore', () => {
  function setup() {
    const quest = createQuestStoreMock();
    const whatsNew = createWhatsNewServiceMock();
    TestBed.configureTestingModule({
      providers: [
        OnboardingStore,
        provideQuestStoreMock(quest),
        provideWhatsNewServiceMock(whatsNew),
        provideClockServiceMock(createClockServiceMock()),
      ],
    });
    return { store: TestBed.inject(OnboardingStore), quest, whatsNew };
  }

  it('keeps answers without saving them', () => {
    const { store, quest } = setup();

    store.update({ calorieGoal: 2000 });

    expect(store.$draft().calorieGoal).toBe(2000);
    expect(quest.setUp).not.toHaveBeenCalled();
  });

  it('saves every answer at once when it finishes', () => {
    const { store, quest } = setup();
    store.update({ weights: { currentKg: 92.4, goalKg: 85 }, calorieGoal: 2000 });

    expect(store.finish()).toBe(true);
    expect(quest.setUp).toHaveBeenCalledExactlyOnceWith({
      currentKg: 92.4,
      goalKg: 85,
      weightGoalAim: { by: 'pace', kgPerWeek: 0.5 },
      calorieGoal: 2000,
      bodyWeightUnit: 'kg',
      plan: emptyQuest().settings.plan,
      exercises: emptyQuest().exercises,
      treatIds: emptyQuest().treats.map((t) => t.id),
      liftUnit: 'kg',
      distanceUnit: 'km',
      theme: 'system',
      reminders: emptyQuest().settings.reminders,
      steps: emptyQuest().settings.steps,
    });
  });

  it("counts every What's new note as seen, since it's all new to a new install", () => {
    const { store, whatsNew } = setup();
    store.update({ weights: { currentKg: 92.4, goalKg: 85 } });

    store.finish();

    expect(whatsNew.markAllSeen).toHaveBeenCalledOnce();
  });

  it("leaves What's new alone if it can't finish", () => {
    const { store, whatsNew } = setup();

    expect(store.finish()).toBe(false);
    expect(whatsNew.markAllSeen).not.toHaveBeenCalled();
  });

  it('offers the library as well as the starter list', () => {
    const { store } = setup();

    expect(store.$exercises()).toHaveLength(
      emptyQuest().exercises.length + EXERCISE_LIBRARY.length,
    );
  });

  it('adds an exercise of your own, ticked, and saves it at the end', () => {
    const { store, quest } = setup();
    store.update({ weights: { currentKg: 92.4, goalKg: 85 } });

    store.addExercise('Hip thrust', 'shoulders-legs', 'barbell');
    store.addExercise('   ', 'shoulders-legs', 'barbell');
    store.finish();

    expect(store.$draft().customExercises).toHaveLength(1);
    expect(quest.setUp.mock.calls[0]?.[0].exercises.at(-1)).toMatchObject({
      id: 'id-1',
      name: 'Hip thrust',
    });
  });

  it('saves nothing without the weights', () => {
    const { store, quest } = setup();

    expect(store.finish()).toBe(false);
    expect(quest.setUp).not.toHaveBeenCalled();
  });
});
