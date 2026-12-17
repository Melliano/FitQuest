/** One line of "What's new": something a person would notice in an update. */
export interface WhatsNewNote {
  /** Goes up by one with each note and never changes, so the phone can remember the last one seen. */
  readonly id: number;
  /** The day it shipped, `yyyy-mm-dd`. */
  readonly released: string;
  readonly kind: WhatsNewKind;
  /** An ionicon (`ionicons/icons`). */
  readonly icon: string;
  /** Under 40 characters. */
  readonly title: string;
  /** One plain sentence about what the person can now do, under 100 characters. */
  readonly text: string;
  /** Where "Show me" goes, if the note is about one screen. A path inside the Today tab. */
  readonly link?: string;
}

/** Something new, or a fix a person would notice. */
export type WhatsNewKind = 'new' | 'fix';
