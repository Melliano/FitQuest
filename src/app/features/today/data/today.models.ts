import type { WeightSummary } from '@core/models/weight.models';
import type { GoalRowVm } from '@shared/ui/goal-row.models';
import type { IsoDate } from '@shared/models/iso-date.models';
import type { MissionDayVm } from '../ui/mission-days.models';
import type { WeekPlanDayVm } from '../ui/week-plan.models';

/** A small card at the top of Today: how much of a period's goals are done. */
export interface PeriodCardVm {
  readonly id: 'daily' | 'weekly' | 'monthly';
  readonly label: string;
  /** "2 of 3". */
  readonly count: string;
  readonly note: string;
  readonly percent: number;
}

/** Where tapping a mission goes: a screen pushed onto Today, opened ready for that mission. */
export interface MissionLink {
  readonly path: string;
  /** `{ activity: 'calories' }` opens Log with Calories picked. */
  readonly queryParams: Readonly<Record<string, string>> | undefined;
}

/** A mission, with where to go to do it while it isn't done, or whether a tap marks a rest day. */
export interface MissionVm extends GoalRowVm {
  readonly link: MissionLink | undefined;
  readonly isRestToggle: boolean;
  /** Done from something logged, so a tap unticks it (with Undo). */
  readonly isUntickable: boolean;
  /** A planned session still open on a day that takes swaps: holding it picks something else. */
  readonly canSwap: boolean;
}

/** The nudge on Today when an earlier day still has something to log. */
export interface CatchUpVm {
  /** The most recent day with something open: tapping the card shows it. */
  readonly day: IsoDate;
  /** "Forgot to tick yesterday?" */
  readonly title: string;
  /** "Run and calories are still open. 1 more day has some too." */
  readonly detail: string;
}

/**
 * "Add a session" under the missions, and the sheet a held session opens to swap it, on days that
 * take more than the plan.
 */
export interface SessionActionsVm {
  /** "Thu 17 Dec · 2 sessions a day earn points". */
  readonly addNote: string;
  /**
   * "Instead of your run", the swap sheet's title, or undefined when nothing planned is still open
   * to swap (then there's no hint to hold one either).
   */
  readonly swapNote: string | undefined;
}

export interface TodayVm {
  /** The day whose missions are shown: today, or an earlier day being caught up. */
  readonly day: IsoDate;
  readonly isToday: boolean;
  /** "Today's missions", or "Tuesday's missions". */
  readonly title: string;
  /** "Wed 16 Dec", or "Tue 15 Dec · yesterday". */
  readonly date: string;
  /** Today and the 7 days before it, whose missions can still be ticked. */
  readonly days: readonly MissionDayVm[];
  /** Shown on today only, when an earlier day has something open. */
  readonly catchUp: CatchUpVm | undefined;
  readonly points: string;
  /** The balance as a number, for the counter that counts to it. */
  readonly balance: number;
  /** "5-day streak", or undefined with no streak yet. */
  readonly streak: string | undefined;
  readonly periods: readonly PeriodCardVm[];
  readonly missions: readonly MissionVm[];
  /** Undefined on days before sessions could be added or swapped. */
  readonly sessionActions: SessionActionsVm | undefined;
  readonly bonus: { readonly label: string; readonly points: string; readonly isEarned: boolean };
  readonly week: readonly WeekPlanDayVm[];
  /** "3 lifts · 3 runs · 1 rest". */
  readonly weekSummary: string;
  readonly level: { readonly label: string; readonly toNext: string; readonly percent: number };
  /** The weight card, once there's a weigh-in. */
  readonly weight: WeightSummary | undefined;
  readonly nextTreat:
    { readonly title: string; readonly cost: string; readonly toGo: string } | undefined;
}
