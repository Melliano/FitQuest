export interface CalorieRingVm {
  /** "1,480". */
  readonly value: string;
  /** "of 1,750 kcal". */
  readonly caption: string;
  /** 0–100: how much of the goal is eaten. */
  readonly percent: number;
  readonly isOver: boolean;
  /** "1,480 of 1,750 kcal today". */
  readonly label: string;
}
