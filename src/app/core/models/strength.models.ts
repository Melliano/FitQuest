import type { IsoDate } from '@shared/models/iso-date.models';
import type { LiftSet } from './quest.models';

/** One exercise's sets from one lifting session. */
export interface ExerciseSession {
  readonly date: IsoDate;
  readonly sets: readonly LiftSet[];
  /** The best estimated 1-rep max among the sets, in kg. 0 when no set counts (over 12 reps). */
  readonly bestOneRepMax: number;
  /** The most reps in one set. What bodyweight exercises track. */
  readonly mostReps: number;
}

/** A best weight and when it was lifted. */
export interface DatedBest {
  readonly kg: number;
  readonly reps: number;
  readonly date: IsoDate;
}

/** Everything worked out about one exercise from its sessions. Never stored. */
export interface ExerciseBests {
  /** Best estimated 1-rep max, from the set that gave it. */
  readonly oneRepMax: (DatedBest & { readonly estimate: number }) | undefined;
  readonly heaviest: DatedBest | undefined;
  /** The heaviest weight lifted for at least 3, 5 and 8 reps. */
  readonly forReps: readonly { readonly reps: number; readonly best: DatedBest | undefined }[];
  readonly mostReps: { readonly reps: number; readonly date: IsoDate } | undefined;
}

/** What to try next time, from how the last session went. */
export type NextWeightHint =
  | { readonly kind: 'first-time' }
  | { readonly kind: 'add'; readonly kg: number; readonly lastKg: number }
  | { readonly kind: 'repeat'; readonly kg: number }
  | { readonly kind: 'more-reps'; readonly lastReps: number };
