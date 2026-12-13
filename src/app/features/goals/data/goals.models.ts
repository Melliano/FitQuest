import type { GoalRowVm } from '@shared/ui/goal-row.models';

export interface GoalsVm {
  readonly date: string;
  /** The Weight card: "84.8 kg" and "▼ 0.4 kg a week · 80.0 kg by ~7 Mar". */
  readonly weight: { readonly value: string; readonly sub: string };
  /** The My lifts card. */
  readonly lifts: { readonly value: string; readonly sub: string };
  readonly heading: string;
  readonly when: string;
  /** "3 of 5 done". */
  readonly done: string;
  readonly bonus: string;
  readonly goals: readonly GoalRowVm[];
}
