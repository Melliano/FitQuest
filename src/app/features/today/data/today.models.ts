import type { WeightSummary } from '@core/models/weight.models';
import type { GoalRowVm } from '@shared/ui/goal-row.models';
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
}

export interface TodayVm {
  readonly date: string;
  readonly points: string;
  /** The balance as a number, for the counter that counts to it. */
  readonly balance: number;
  /** "5-day streak", or undefined with no streak yet. */
  readonly streak: string | undefined;
  readonly periods: readonly PeriodCardVm[];
  readonly missions: readonly MissionVm[];
  readonly bonus: { readonly label: string; readonly points: string; readonly isEarned: boolean };
  readonly week: readonly WeekPlanDayVm[];
  readonly weekSummary: string;
  readonly level: { readonly label: string; readonly toNext: string; readonly percent: number };
  /** The weight card, once there's a weigh-in. */
  readonly weight: WeightSummary | undefined;
  readonly nextTreat:
    | { readonly title: string; readonly cost: string; readonly toGo: string }
    | undefined;
}
