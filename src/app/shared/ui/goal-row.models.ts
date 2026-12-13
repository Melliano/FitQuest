/** One mission or goal as a row shows it: already worded and formatted. */
export interface GoalRowVm {
  readonly id: string;
  readonly title: string;
  readonly detail: string;
  /** "+52", "+1,000". */
  readonly points: string;
  readonly isDone: boolean;
  /** Done just now, so it celebrates: the tick pops and the row flashes green. */
  readonly isJustDone?: boolean;
  readonly tone: 'training' | 'food';
  /** An ionicons SVG. */
  readonly icon: string;
  /** Set to show a progress bar under the title (Goals screen); leave out for a plain row (Today). */
  readonly percent?: number;
}
