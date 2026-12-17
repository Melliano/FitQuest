// Test data builders for "What's new" notes (docs/testing.md §5).
import type { WhatsNewNote } from '@core/models/whats-new.models';
import { sparklesOutline } from 'ionicons/icons';

/** A note; give an id so tests can tell notes apart. */
export function aNote(overrides: Partial<WhatsNewNote> & Pick<WhatsNewNote, 'id'>): WhatsNewNote {
  return {
    released: '2026-12-17',
    kind: 'new',
    icon: sparklesOutline,
    title: `Note ${overrides.id}`,
    text: `What note ${overrides.id} lets you do.`,
    ...overrides,
  };
}
