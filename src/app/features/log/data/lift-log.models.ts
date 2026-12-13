import type { EntryId, LiftSession } from '@core/models/quest.models';

/** One set row as typed, in the person's lift unit. */
export interface SetRowState {
  readonly weight: number | null;
  readonly reps: number | null;
  readonly isDone: boolean;
}

/** The sets being logged for one exercise. */
export interface ExerciseLogState {
  readonly exerciseId: EntryId;
  readonly rows: readonly SetRowState[];
}

/** A change to one field of one set row. */
export interface SetChange {
  readonly index: number;
  readonly field: 'weight' | 'reps';
  readonly value: number | null;
}

export interface SetRowVm {
  /** "1", "2"… */
  readonly label: string;
  readonly weight: number | null;
  readonly reps: number | null;
  readonly isDone: boolean;
}

/** One exercise's card on the Log screen. */
export interface ExerciseCardVm {
  readonly id: string;
  readonly name: string;
  /** "Last: 3 × 8 at 70 kg · best 1RM 90.4 kg", or "First time". */
  readonly last: string;
  /** "You hit 3 × 8 last time, so try 72.5 kg today". */
  readonly hint: string | undefined;
  readonly weightLabel: string;
  readonly rows: readonly SetRowVm[];
  /** "Est. 1RM today 91.8 kg" or "Most reps 14", from the ticked sets. */
  readonly today: string | undefined;
  readonly isNewBest: boolean;
  /** "2 of 3 sets". */
  readonly progress: string;
}

/** Which exercises the picker lists: one plan day's, or the whole list. */
export type PickerFilter = LiftSession | 'all';

/** One exercise in the picker. */
export interface PickerRowVm {
  readonly id: string;
  readonly name: string;
  /** "Barbell · 3 × 8". */
  readonly meta: string;
  /** Already on today's log, so it can't be added twice. */
  readonly isAdded: boolean;
}
