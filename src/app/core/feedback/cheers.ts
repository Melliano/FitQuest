import type { QuestEntryDraft } from '@core/models/quest.models';
import { assertNever } from '@shared/util/assert-never';

/** What was just done, for the short line that cheers it. */
type CheerKind =
  | 'lift'
  | 'run'
  | 'walk'
  | 'cycle'
  | 'swim'
  | 'timed'
  | 'steps'
  | 'calories'
  | 'weigh-in'
  | 'day-won';

/** A few lines each, so the same one doesn't come up every time. */
const CHEERS: Readonly<Record<CheerKind, readonly string[]>> = {
  lift: ['Strong work.', 'Lifted and logged.', 'That one counts.'],
  run: ['Nice run.', 'Legs earned that.', 'Another run in the bank.'],
  walk: ['Good walk.', 'Every step counts.'],
  cycle: ['Nice ride.', 'Wheels turned, points earned.'],
  swim: ['Nice swim.', 'Lengths in the bank.'],
  timed: ['Session done.', 'Time well spent.', 'That one counts.'],
  steps: ['Steps logged.', 'Every step counts.'],
  calories: ['Calories in. Easy points.', 'Logged. Nicely done.'],
  'weigh-in': ['Weighed in.', 'On the scales and on track.'],
  'day-won': ['Clean sweep. Day won.', 'All done today. Brilliant.'],
};

/**
 * A short positive line for the toast after logging, "Nice run.". `turn` picks which line (pass
 * something that changes each time, like how many entries there are) so tests stay predictable.
 */
export function cheer(draft: QuestEntryDraft | 'day-won', turn: number): string {
  const lines = CHEERS[cheerKind(draft)];
  return lines[Math.abs(turn) % lines.length] ?? '';
}

function cheerKind(draft: QuestEntryDraft | 'day-won'): CheerKind {
  if (draft === 'day-won') {
    return draft;
  }
  switch (draft.kind) {
    case 'cardio':
      return draft.activity;
    case 'lift':
    case 'timed':
    case 'steps':
    case 'calories':
    case 'weigh-in':
      return draft.kind;
    default:
      return assertNever(draft);
  }
}
