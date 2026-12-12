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

export interface TodayVm {
  readonly date: string;
  readonly points: string;
  /** "5-day streak", or undefined with no streak yet. */
  readonly streak: string | undefined;
  readonly periods: readonly PeriodCardVm[];
  readonly missions: readonly GoalRowVm[];
  readonly bonus: { readonly label: string; readonly points: string; readonly isEarned: boolean };
  readonly week: readonly WeekPlanDayVm[];
  readonly weekSummary: string;
  readonly level: { readonly label: string; readonly toNext: string; readonly percent: number };
  readonly nextTreat:
    { readonly title: string; readonly cost: string; readonly toGo: string } | undefined;
}
