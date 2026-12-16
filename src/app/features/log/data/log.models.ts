import type { ActivityId, Effort } from '@core/models/quest.models';

/** What can be logged, as the picker shows it: any activity, steps, calories or a weigh-in. */
export type LogOption = ActivityId | 'steps' | 'calories' | 'weigh-in';

/** Which fields the form shows for an option. */
export type LogFields = 'cardio' | 'lift' | 'timed' | 'steps' | 'calories' | 'weigh-in';

/** The form as typed, before it's checked. */
export interface LogFormValue {
  readonly option: LogOption;
  /** In the distance unit chosen in Settings (km or mi). */
  readonly distance: number | null;
  /** "31:40". */
  readonly time: string;
  readonly effort: Effort;
  /** A timed session's length. */
  readonly minutes: number | null;
  readonly steps: number | null;
  readonly kcal: number | null;
  /** In the body-weight input unit chosen in Settings (kg, or lb for pounds and stones). */
  readonly weight: number | null;
}

export interface PointsPreviewVm {
  readonly lines: readonly {
    readonly id: string;
    readonly label: string;
    readonly points: string;
    readonly isMilestone: boolean;
  }[];
  /** "+302 pts". */
  readonly total: string;
}
