import type { GoalRowVm } from '@shared/ui/goal-row.models';

export interface GoalsVm {
  readonly date: string;
  /** "Weight · goal 80.0 kg". */
  readonly weightLabel: string;
  /** "84.6 kg", or "No weigh-in yet". */
  readonly weight: string;
  /** "−3.4" since the start weight, or undefined. */
  readonly change: string | undefined;
  readonly heading: string;
  readonly when: string;
  /** "3 of 5 done". */
  readonly done: string;
  readonly bonus: string;
  readonly goals: readonly GoalRowVm[];
}
