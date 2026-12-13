/** One row of a ValueList: a name on the left, what it's set to on the right. */
export interface ValueRow {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  /** Tints the value: green for training, muted for nothing planned. */
  readonly tone: 'quest' | 'muted';
}
