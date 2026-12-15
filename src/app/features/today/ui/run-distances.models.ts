import type { IsoDate } from '@shared/models/iso-date.models';
import type { DistanceUnit } from '@shared/models/units.models';

/** One run in the Run distances sheet. */
export interface RunDistanceRowVm {
  /** Its place among the week's runs. */
  readonly index: number;
  /** "Thu 17 Dec". */
  readonly day: string;
  /** "Today", "Done · planned 5 km", "Any distance counts"… */
  readonly note: string;
  /** "6 km", "Any", or what was run for a run already done. */
  readonly value: string;
  /** The distance to type over, in the unit shown, or null for "Any". */
  readonly input: number | null;
  /** Already run. */
  readonly isDone: boolean;
  /** Gone or already run, so it can't change. */
  readonly isLocked: boolean;
  /** False at "Any", which is as short as it goes. */
  readonly canShorten: boolean;
  /** "Thursday 17 December, distance in km", for the field. */
  readonly label: string;
}

/** One week in the Run distances sheet. */
export interface RunWeekVm {
  readonly weekOf: IsoDate;
  /** "This week", "Next week", "Week of 28 Dec". */
  readonly title: string;
  /** "14 Dec – 20 Dec". */
  readonly dates: string;
  /** "Same as last week until you change it". */
  readonly source: string;
  /** The week has distances of its own, not copied from an earlier one. */
  readonly isOwn: boolean;
  readonly unit: DistanceUnit;
  readonly rows: readonly RunDistanceRowVm[];
  /** "21 km". */
  readonly total: string;
  readonly goalNote: string;
  readonly goalPercent: number;
  readonly isGoalCovered: boolean;
  readonly canGoBack: boolean;
  readonly canGoForward: boolean;
}

/** A run's distance typed in, or stepped with − or +, in the unit shown. */
export interface RunDistanceChange {
  readonly index: number;
  readonly value: number;
}
