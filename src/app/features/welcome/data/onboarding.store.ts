import { Injectable, computed, inject, signal } from '@angular/core';
import type { Equipment, LiftSession } from '@core/models/quest.models';
import { ClockService } from '@core/platform/clock.service';
import { toEntryId } from '@core/quest/defaults';
import { EXERCISE_LIBRARY } from '@core/quest/exercise-library';
import { QuestStore } from '@core/quest/quest.store';
import { WhatsNewService } from '@core/whats-new/whats-new.service';
import { customExercise, exerciseChoices, startDraft, toSetup } from './welcome.mappers';
import type { OnboardingDraft } from './welcome.models';

/**
 * Onboarding's answers while the person steps through it (§4.2: provided on the /welcome route,
 * so it lives as long as onboarding does). Nothing reaches QuestStore until `finish()`.
 */
@Injectable()
export class OnboardingStore {
  private readonly quest = inject(QuestStore);
  private readonly clock = inject(ClockService);
  private readonly whatsNew = inject(WhatsNewService);

  private readonly $draftState = signal<OnboardingDraft>(startDraft(this.quest.$data()));
  readonly $draft = this.$draftState.asReadonly();
  /** The exercises to pick from on the lifts step: starter list, library and any added. */
  readonly $exercises = computed(() =>
    exerciseChoices(
      this.quest.$data().exercises,
      EXERCISE_LIBRARY,
      this.$draftState().customExercises,
    ),
  );
  /** The starter treats to pick from on the treats step. */
  readonly $treats = computed(() => this.quest.$data().treats);

  update(changes: Partial<OnboardingDraft>): void {
    this.$draftState.update((draft) => ({ ...draft, ...changes }));
  }

  /** Adds an exercise of the person's own to a lift day, ticked. Blank names add nothing. */
  addExercise(name: string, session: LiftSession, equipment: Equipment): void {
    if (name.trim() === '') {
      return;
    }
    const exercise = customExercise(toEntryId(this.clock.newId()), name, session, equipment);
    this.$draftState.update((draft) => ({
      ...draft,
      customExercises: [...draft.customExercises, exercise],
      exerciseIds: [...draft.exerciseIds, exercise.id],
    }));
  }

  /**
   * Saves every answer at once. False if the weight step was never filled in. Everything is new to
   * a new install, so its "What's new" notes count as seen.
   */
  finish(): boolean {
    const setup = toSetup(this.$draftState(), this.$exercises());
    if (!setup) {
      return false;
    }
    this.quest.setUp(setup);
    void this.whatsNew.markAllSeen();
    return true;
  }
}
