/** One activity to pick: "Yoga", "+60 at 30 min". */
export interface ActivityChoiceVm {
  readonly id: string;
  readonly label: string;
  /** What it earns. */
  readonly detail: string;
  /** An ionicons SVG. */
  readonly icon: string;
}

/** A group of activities under a heading: "Lifting", "Cardio · points per km". */
export interface ActivityGroupVm {
  readonly id: string;
  readonly title: string;
  readonly choices: readonly ActivityChoiceVm[];
}
