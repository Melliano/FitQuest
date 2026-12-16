import type { Weekday } from '@shared/models/iso-date.models';

/** One session planned on the day, with its amount when it has one to set. */
export interface PlanSessionRowVm {
  readonly index: number;
  /** "Yoga", "Walk". */
  readonly name: string;
  /** An ionicons SVG. */
  readonly icon: string;
  /** "30 min", "5 km", "Any distance", or what sets it: "Set in Run distances". */
  readonly amount: string | undefined;
  /** It has an amount − and + change (timed sessions, walks, rides and swims). */
  readonly canStep: boolean;
  readonly canStepDown: boolean;
}

/** Another day this one can swap with: "Sat · Run". */
export interface PlanSwapChoiceVm {
  readonly weekday: Weekday;
  readonly label: string;
}

/** The sheet for one day of the plan, as edited so far. */
export interface PlanDayVm {
  /** "Thursday". */
  readonly title: string;
  readonly rows: readonly PlanSessionRowVm[];
  readonly isRest: boolean;
  /** "Only 2 sessions a day earn points", once there are more planned than that. */
  readonly warning: string | undefined;
  readonly swapWith: readonly PlanSwapChoiceVm[];
}

/** − or + on one session's amount. */
export interface PlanAmountStep {
  readonly index: number;
  readonly direction: 1 | -1;
}
