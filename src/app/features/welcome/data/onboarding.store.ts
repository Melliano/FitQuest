import { Injectable, computed, inject, signal } from '@angular/core';
import { QuestStore } from '@core/quest/quest.store';
import { startDraft, toSetup } from './welcome.mappers';
import type { OnboardingDraft } from './welcome.models';

/**
 * Onboarding's answers while the person steps through it (§4.2: provided on the /welcome route,
 * so it lives as long as onboarding does). Nothing reaches QuestStore until `finish()`.
 */
@Injectable()
export class OnboardingStore {
  private readonly quest = inject(QuestStore);

  private readonly $draftState = signal<OnboardingDraft>(startDraft(this.quest.$data()));
  readonly $draft = this.$draftState.asReadonly();
  /** The starter exercises to pick from on the lifts step. */
  readonly $exercises = computed(() => this.quest.$data().exercises);
  /** The starter treats to pick from on the treats step. */
  readonly $treats = computed(() => this.quest.$data().treats);

  update(changes: Partial<OnboardingDraft>): void {
    this.$draftState.update((draft) => ({ ...draft, ...changes }));
  }

  /** Saves every answer at once. False if the weight step was never filled in. */
  finish(): boolean {
    const setup = toSetup(this.$draftState());
    if (!setup) {
      return false;
    }
    this.quest.setUp(setup);
    return true;
  }
}
