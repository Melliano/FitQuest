import type { Weekday } from '@shared/models/iso-date.models';

/** One day in the week plan strip. */
export interface WeekPlanDayVm {
  readonly date: string;
  readonly weekday: Weekday;
  /** "M", "T"… */
  readonly letter: string;
  /** "Chest\nTris", "Run", "Rest". */
  readonly tag: string;
  /** A run day's distance: what was run once it's done, else what the run plan says. */
  readonly distance: string | undefined;
  /** "Shoulders & legs", for the hint while it's picked up. */
  readonly session: string;
  readonly state: 'done' | 'today' | 'rest' | 'upcoming' | 'missed';
  /** Read out instead of the letter and tag: "Monday, chest and triceps, done". */
  readonly description: string;
  /** Days already gone, and today once it's done, keep their session so their points don't move. */
  readonly canMove: boolean;
}

/** Two days whose sessions swap. */
export interface PlanSwap {
  readonly from: Weekday;
  readonly to: Weekday;
}
