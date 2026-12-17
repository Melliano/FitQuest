/** One mission or goal as a row shows it: already worded and formatted. */
export interface GoalRowVm {
  readonly id: string;
  readonly title: string;
  readonly detail: string;
  /** "+52", "+1,000". */
  readonly points: string;
  readonly isDone: boolean;
  /** Can't be done any more (over on calories): the tick shows a cross. */
  readonly isMissed?: boolean;
  /** Done just now, so it celebrates: the tick pops and the row flashes green. */
  readonly isJustDone?: boolean;
  /** Started but not finished (a lift day with sets typed), so the tick shows it's under way. */
  readonly isInProgress?: boolean;
  readonly tone: 'training' | 'food';
  /** An ionicons SVG. */
  readonly icon: string;
  /** Set to show a progress bar under the title (Goals screen); leave out for a plain row (Today). */
  readonly percent?: number;
}
