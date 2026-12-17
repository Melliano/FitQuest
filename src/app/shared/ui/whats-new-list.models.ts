/** One note in a "What's new" list. */
export interface WhatsNewItemVm {
  readonly id: number;
  /** A new feature gets a green tile; a fix a grey one. */
  readonly kind: 'new' | 'fix';
  /** An ionicon (`ionicons/icons`). */
  readonly icon: string;
  readonly title: string;
  readonly text: string;
  /** Set when the note is about one screen: it gets a "Show me" link there. */
  readonly link?: string;
}
