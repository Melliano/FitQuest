import type { GoalRowVm } from '@shared/ui/goal-row.models';
import type { LedgerRowVm } from '@shared/ui/ledger.models';
import type { SharePart } from '@shared/ui/share-bar';

/** "Your points": the balance as a sum, where it came from, day by day, and what was spent. */
export interface PointsVm {
  readonly balance: string;
  readonly earned: string;
  /** "earned since 1 Dec". */
  readonly earnedLabel: string;
  readonly spent: string;
  readonly sourcesTitle: string;
  readonly bar: readonly SharePart[];
  readonly barLabel: string;
  readonly sources: readonly LedgerRowVm[];
  /** "This week · 600 so far". */
  readonly daysNote: string;
  readonly days: readonly LedgerRowVm[];
  /** There are days before the ones shown. */
  readonly hasEarlier: boolean;
  readonly treats: readonly LedgerRowVm[];
}

/** One day, mission by mission. */
export interface PointsDayVm {
  /** "Tue 15 Dec". */
  readonly eyebrow: string;
  /** "Tuesday", or "Today". */
  readonly title: string;
  readonly total: string;
  readonly missions: readonly GoalRowVm[];
  /** The "every mission done" bonus, earned or not. */
  readonly bonus: LedgerRowVm;
}
