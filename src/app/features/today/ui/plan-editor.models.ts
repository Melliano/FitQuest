import type { Weekday } from '@shared/models/iso-date.models';

/** One row of the plan editor: a fixed day and the session planned for it. */
export interface PlanEditorDayVm {
  readonly weekday: Weekday;
  /** "Monday". */
  readonly day: string;
  /** "Chest & triceps", "Run", "Rest". */
  readonly session: string;
  readonly isToday: boolean;
}

/** A session dragged from one day to another. */
export interface PlanMove {
  readonly from: Weekday;
  readonly to: Weekday;
}
