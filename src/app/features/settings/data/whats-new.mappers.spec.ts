import { aNote } from '../../../../testing/builders/whats-new';
import { latestNote, toWhatsNewDays } from './whats-new.mappers';

describe('toWhatsNewDays', () => {
  it('groups notes by the day they shipped, newest day first', () => {
    const notes = [
      aNote({ id: 4, released: '2026-12-17' }),
      aNote({ id: 3, released: '2026-12-17' }),
      aNote({ id: 2, released: '2026-12-15' }),
      aNote({ id: 1, released: '2026-12-20' }),
    ];

    const days = toWhatsNewDays(notes);

    expect(days.map((d) => [d.label, d.notes.map((n) => n.id)])).toEqual([
      ['Sun 20 Dec', [1]],
      ['Thu 17 Dec', [4, 3]],
      ['Tue 15 Dec', [2]],
    ]);
  });

  it('leaves out Show me, which would leave Settings', () => {
    const [day] = toWhatsNewDays([aNote({ id: 1, link: '/today/points' })]);

    expect(day?.notes[0]?.link).toBeUndefined();
  });

  it('has no days without notes', () => {
    expect(toWhatsNewDays([])).toEqual([]);
  });
});

describe('latestNote', () => {
  it('names the day of the newest note', () => {
    expect(latestNote([aNote({ id: 1, released: '2026-12-17' })])).toBe('Latest: Thu 17 Dec');
    expect(latestNote([])).toBe('Nothing yet');
  });
});
