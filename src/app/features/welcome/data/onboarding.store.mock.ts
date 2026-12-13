import { signal, type Provider } from '@angular/core';
import { emptyQuest } from '@core/quest/defaults';
import { startDraft } from './welcome.mappers';
import type { OnboardingDraft } from './welcome.models';
import { OnboardingStore } from './onboarding.store';

export function createOnboardingStoreMock(draft: OnboardingDraft = startDraft(emptyQuest())) {
  const $draft = signal(draft);
  return {
    $draft,
    $exercises: signal(emptyQuest().exercises),
    $treats: signal(emptyQuest().treats),
    update: vi.fn<OnboardingStore['update']>(),
    finish: vi.fn<OnboardingStore['finish']>().mockReturnValue(true),
  } satisfies Partial<OnboardingStore>;
}

export type OnboardingStoreMock = ReturnType<typeof createOnboardingStoreMock>;

export function provideOnboardingStoreMock(mock = createOnboardingStoreMock()): Provider {
  return { provide: OnboardingStore, useValue: mock };
}
