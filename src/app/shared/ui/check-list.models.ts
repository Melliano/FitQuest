/** One item of a CheckList. */
export interface CheckItem {
  readonly id: string;
  readonly label: string;
  /** A short note on the right, such as "3 × 8". */
  readonly detail: string;
  readonly checked: boolean;
}
