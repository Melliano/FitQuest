import type { Equipment, LiftSession, TrackBy } from '@core/models/quest.models';
import type { LineChartVm } from '@shared/ui/line-chart.models';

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

/** How far back the exercise history chart goes. */
export type HistoryRange = '8w' | '6m' | 'all';

export interface HistoryBestVm {
  /** "Heaviest", "5 reps", "Most reps". */
  readonly label: string;
  /** "80 kg", "–" before there is one. */
  readonly value: string;
  /** "× 3 · 16 Nov". */
  readonly when: string;
}

export interface HistorySessionVm {
  readonly date: string;
  /** "72.5 kg × 8, 8, 7", or "12, 10, 9 reps". */
  readonly sets: string;
  /** "91.8" (est. 1RM in the lift unit) or "12" (most reps). */
  readonly score: string;
  /** The session that set the all-time best. */
  readonly isBest: boolean;
}

/** One exercise's history page. */
export interface ExerciseHistoryVm {
  readonly name: string;
  /** "Barbell · 3 × 8 · Chest & triceps". */
  readonly detail: string;
  /** "Estimated 1-rep max" or "Most reps". */
  readonly heroLabel: string;
  readonly hero: string;
  readonly trend: string | undefined;
  readonly trendTone: TrendTone;
  readonly chart: LineChartVm | undefined;
  readonly bests: readonly HistoryBestVm[];
  /** "Est. 1RM" or "Reps", above the session scores. */
  readonly scoreLabel: string;
  /** Newest first. */
  readonly sessions: readonly HistorySessionVm[];
}
