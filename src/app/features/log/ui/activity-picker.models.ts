export interface ActivityOptionVm {
  readonly id: string;
  readonly label: string;
  /** An ionicons SVG. */
  readonly icon: string;
  /** Calorie and food options use the orange accent. */
  readonly isFood: boolean;
}
