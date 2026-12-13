import { TestBed } from '@angular/core/testing';
import { createQuestStoreMock, provideQuestStoreMock } from '@core/quest/quest.store.mock';
import { emptyQuest } from '@core/quest/defaults';
import { OnboardingStore } from './onboarding.store';

describe('OnboardingStore', () => {
  function setup() {
    const quest = createQuestStoreMock();
    TestBed.configureTestingModule({ providers: [OnboardingStore, provideQuestStoreMock(quest)] });
    return { store: TestBed.inject(OnboardingStore), quest };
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
      exerciseIds: emptyQuest().exercises.map((e) => e.id),
      treatIds: emptyQuest().treats.map((t) => t.id),
      liftUnit: 'kg',
      distanceUnit: 'km',
      theme: 'system',
      reminders: emptyQuest().settings.reminders,
    });
  });

  it('saves nothing without the weights', () => {
    const { store, quest } = setup();

    expect(store.finish()).toBe(false);
    expect(quest.setUp).not.toHaveBeenCalled();
  });
});
