import type { WhatsNewNote } from '@core/models/whats-new.models';

/** The sheet shows this many notes at most; the rest are a "See all" away. */
export const SHEET_NOTE_LIMIT = 4;

/** The notes newer than the last one this phone has shown, newest first. */
export function unseenNotes(
  notes: readonly WhatsNewNote[],
  seenUpTo: number,
): readonly WhatsNewNote[] {
  return notes.filter((note) => note.id > seenUpTo).sort((a, b) => b.id - a.id);
}

/** The id to remember once these notes have been shown: the newest one, or 0 with none. */
export function newestId(notes: readonly WhatsNewNote[]): number {
  return notes.reduce((newest, note) => Math.max(newest, note.id), 0);
}

/** What the sheet lists, and how many more notes "See all" holds. */
export function sheetNotes(unseen: readonly WhatsNewNote[]): {
  readonly shown: readonly WhatsNewNote[];
  readonly more: number;
} {
  return {
    shown: unseen.slice(0, SHEET_NOTE_LIMIT),
    more: Math.max(0, unseen.length - SHEET_NOTE_LIMIT),
  };
}
