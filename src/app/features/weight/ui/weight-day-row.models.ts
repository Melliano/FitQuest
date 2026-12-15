import type { IsoDate } from '@shared/models/iso-date.models';

/** One day on History's Day view. */
export interface DayRowVm {
  readonly key: IsoDate;
  /** "Today" or "Mon". */
  readonly weekday: string;
  /** "14 Dec". */
  readonly date: string;
  /** "84.5", or undefined on a day without a weigh-in. */
  readonly weight: string | undefined;
  /** "−0.4" since the weigh-in before, or "–" for the first. */
  readonly change: string;
  readonly isGain: boolean;
  /** "trend 84.8", or "" before the first weigh-in. */
  readonly trend: string;
  /** Lighter than each of the 10 weigh-ins before it. */
  readonly isLow: boolean;
  /** "kg" or "lb". */
  readonly unit: string;
  /** Read out for the whole row: "Monday 14 December, 84.5 kg, down 0.4". */
  readonly label: string;
  /** In the last 7 days, so it can still be fixed or deleted. */
  readonly canFix: boolean;
  /** The weight in the chosen unit, to start the fix sheet from. */
  readonly input: number | undefined;
}
