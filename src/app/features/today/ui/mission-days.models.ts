import type { IsoDate } from '@shared/models/iso-date.models';

/** One day in the strip of days whose missions can still be ticked, today last. */
export interface MissionDayVm {
  readonly date: IsoDate;
  /** "T". */
  readonly letter: string;
  /** "15". */
  readonly number: string;
  /** How much of the day's missions (the ones its bonus needs) are done, 0–100: the ring. */
  readonly percent: number;
  /** How much is missed (over on calories), 0–100: an orange slice after the done part. */
  readonly missedPercent: number;
  /** Every mission done: the date sits in a solid circle. */
  readonly isComplete: boolean;
  /** A day gone by with a session or calories still to log. */
  readonly isOpen: boolean;
  readonly isToday: boolean;
  /** Read out instead of the letter and ring: "Tuesday 15 December, run, 1 of 3 done". */
  readonly description: string;
}
