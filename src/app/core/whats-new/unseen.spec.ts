import { aNote } from '../../../testing/builders/whats-new';
import { newestId, sheetNotes, unseenNotes } from './unseen';

describe('unseenNotes', () => {
  const notes = [aNote({ id: 2 }), aNote({ id: 5 }), aNote({ id: 3 })];

  it('lists notes newer than the last one seen, newest first', () => {
    expect(unseenNotes(notes, 2).map((n) => n.id)).toEqual([5, 3]);
  });

  it('lists every note when none were seen', () => {
    expect(unseenNotes(notes, 0).map((n) => n.id)).toEqual([5, 3, 2]);
  });

  it('lists nothing once the newest was seen', () => {
    expect(unseenNotes(notes, 5)).toEqual([]);
  });
});

describe('newestId', () => {
  it('is the highest id, or 0 with no notes', () => {
    expect(newestId([aNote({ id: 2 }), aNote({ id: 7 }), aNote({ id: 4 })])).toBe(7);
    expect(newestId([])).toBe(0);
  });
});

describe('sheetNotes', () => {
  it('shows up to four and counts the rest', () => {
    const unseen = [6, 5, 4, 3, 2, 1].map((id) => aNote({ id }));

    const { shown, more } = sheetNotes(unseen);

    expect(shown.map((n) => n.id)).toEqual([6, 5, 4, 3]);
    expect(more).toBe(2);
  });

  it('has nothing more with four or fewer', () => {
    expect(sheetNotes([aNote({ id: 1 })]).more).toBe(0);
  });
});
