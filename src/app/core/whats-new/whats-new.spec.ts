import { parseIsoDate } from '@shared/util/dates';
import { WHATS_NEW } from './whats-new';

describe('WHATS_NEW', () => {
  it('lists notes newest first with ids that only go up', () => {
    const ids = WHATS_NEW.map((note) => note.id);

    expect(ids).toEqual([...ids].sort((a, b) => b - a));
    expect(new Set(ids).size).toBe(ids.length);
    expect(Math.min(...ids)).toBe(1);
  });

  it.each(WHATS_NEW.map((note) => [note.id, note] as const))(
    'keeps note %i short and valid',
    (_, note) => {
      expect(parseIsoDate(note.released)).toBeDefined();
      expect(note.title.length).toBeLessThanOrEqual(40);
      expect(note.text.length).toBeLessThanOrEqual(100);
      expect(note.link === undefined || note.link.startsWith('/today/')).toBe(true);
    },
  );
});
