import type { IsoDate } from '@shared/models/iso-date.models';

/** One day in the "pick a day" strip on Calories and Log. */
export interface DayPickerDayVm {
  readonly date: IsoDate;
  /** "Today", "W", "T"… */
  readonly label: string;
  /** "16". */
  readonly number: string;
  /** `missing`: nothing logged on a day that's gone, so it's worth filling in. */
  readonly state: 'logged' | 'over' | 'missing' | 'open';
  /** Read out: "Saturday 12 December, not logged". */
  readonly description: string;
}
