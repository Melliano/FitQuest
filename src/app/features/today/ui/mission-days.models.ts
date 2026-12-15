import type { IsoDate } from '@shared/models/iso-date.models';

/** One day in the strip of days whose missions can still be ticked, today last. */
export interface MissionDayVm {
  readonly date: IsoDate;
  /** "T". */
  readonly letter: string;
  /** "15". */
  readonly number: string;
  /** One dot per mission the day's bonus needs: done or not. */
  readonly dots: readonly boolean[];
  /** A day gone by with a session or calories still to log. */
  readonly isOpen: boolean;
  readonly isToday: boolean;
  /** Read out instead of the letter and dots: "Tuesday 15 December, run, 1 of 3 done". */
  readonly description: string;
}
