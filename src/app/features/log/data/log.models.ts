import type { Effort } from '@core/models/quest.models';

/** What can be logged, as the picker shows it. */
export type LogOption =
  | 'run'
  | 'chest-triceps'
  | 'back-biceps'
  | 'shoulders-legs'
  | 'walk'
  | 'cycle'
  | 'calories'
  | 'weigh-in';

/** Which fields the form shows for an option. */
export type LogFields = 'cardio' | 'lift' | 'calories' | 'weigh-in';

/** The form as typed, before it's checked. */
export interface LogFormValue {
  readonly option: LogOption;
  /** In the distance unit chosen in Settings (km or mi). */
  readonly distance: number | null;
  /** "31:40". */
  readonly time: string;
  readonly effort: Effort;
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
