import type { Equipment, LiftSession, TrackBy } from '@core/models/quest.models';

/** Which exercises the list shows: one lifting session's, or all of them. */
export type LiftsFilter = LiftSession | 'all';

export type TrendTone = 'up' | 'down' | 'flat';

export interface LiftRowVm {
  readonly id: string;
  readonly name: string;
  /** "Barbell · 3 × 8". */
  readonly detail: string;
  /** Best estimated 1RM ("91.8 kg"), most reps ("14 reps"), or "–" before the first session. */
  readonly best: string;
  /** "▲ 6.4 kg in 8 weeks". Undefined without a session from before then. */
  readonly trend: string | undefined;
  readonly trendTone: TrendTone;
  readonly isNewBest: boolean;
}

export interface LiftsVm {
  /** Bench + squat + deadlift best 1RMs, once all three have one. */
  readonly bigThree: { readonly total: string; readonly parts: string } | undefined;
  readonly heading: string;
  readonly rows: readonly LiftRowVm[];
}

/** The New exercise / Edit form as typed. Weights are in the person's lift unit. */
export interface ExerciseFormValue {
  readonly name: string;
  readonly sessions: readonly LiftSession[];
  readonly equipment: Equipment;
  readonly trackBy: TrackBy;
  readonly targetSets: number | null;
  readonly targetReps: number | null;
  readonly step: number | null;
}
