import { signal, type Provider } from '@angular/core';
import { emptyQuest } from '@core/quest/defaults';
import { EXERCISE_LIBRARY } from '@core/quest/exercise-library';
import { startDraft } from './welcome.mappers';
import type { OnboardingDraft } from './welcome.models';
import { OnboardingStore } from './onboarding.store';

export function createOnboardingStoreMock(draft: OnboardingDraft = startDraft(emptyQuest())) {
  const $draft = signal(draft);
  return {
    $draft,
    $exercises: signal([...emptyQuest().exercises, ...EXERCISE_LIBRARY]),
    $treats: signal(emptyQuest().treats),
    update: vi.fn<OnboardingStore['update']>(),
    finish: vi.fn<OnboardingStore['finish']>().mockReturnValue(true),
    addExercise: vi.fn<OnboardingStore['addExercise']>(),
  } satisfies Partial<OnboardingStore>;
}

export type OnboardingStoreMock = ReturnType<typeof createOnboardingStoreMock>;

export function provideOnboardingStoreMock(mock = createOnboardingStoreMock()): Provider {
  return { provide: OnboardingStore, useValue: mock };
}
