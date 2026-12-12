/** One day in the week plan strip. */
export interface WeekPlanDayVm {
  readonly date: string;
  /** "M", "T"… */
  readonly letter: string;
  /** "Chest\nTris", "Run", "Rest". */
  readonly tag: string;
  readonly state: 'done' | 'today' | 'rest' | 'upcoming' | 'missed';
  /** Read out instead of the letter and tag: "Monday, chest and triceps, done". */
  readonly description: string;
}
