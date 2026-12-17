import type { WhatsNewNote } from '@core/models/whats-new.models';
import { parseIsoDate, formatShortDate } from '@shared/util/dates';

/** One day's notes on Settings › What's new. */
export interface WhatsNewDayVm {
  readonly released: string;
  /** "Thu 17 Dec". */
  readonly label: string;
  readonly notes: readonly WhatsNewNote[];
}

/**
 * Notes grouped by the day they shipped, newest day first, in the order given within a day. No
 * "Show me" here: it would leave Settings for another tab, and Back would no longer come back.
 */
export function toWhatsNewDays(notes: readonly WhatsNewNote[]): readonly WhatsNewDayVm[] {
  const days = new Map<string, WhatsNewNote[]>();
  for (const note of notes) {
    const withoutLink: WhatsNewNote = {
      id: note.id,
      released: note.released,
      kind: note.kind,
      icon: note.icon,
      title: note.title,
      text: note.text,
    };
    days.set(note.released, [...(days.get(note.released) ?? []), withoutLink]);
  }
  return [...days.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([released, dayNotes]) => {
      const day = parseIsoDate(released);
      return {
        released,
        label: day === undefined ? released : formatShortDate(day),
        notes: dayNotes,
      };
    });
}

/** "Latest: Thu 17 Dec", under the What's new row on Settings. */
export function latestNote(notes: readonly WhatsNewNote[]): string {
  const newest = toWhatsNewDays(notes)[0];
  return newest === undefined ? 'Nothing yet' : `Latest: ${newest.label}`;
}
