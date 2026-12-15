import { day, TODAY } from '../../../testing/builders/quest';
import { canLogOn, loggableDays, parseLoggableDay } from './backfill';

describe('backfill', () => {
  it('offers today and the 7 days before it', () => {
    const days = loggableDays(TODAY);

    expect(days).toHaveLength(8);
    expect(days[0]).toBe('2026-12-05');
    expect(days.at(-1)).toBe(TODAY);
  });

  it.each([
    { date: '2026-12-12', ok: true },
    { date: '2026-12-05', ok: true },
    { date: '2026-12-04', ok: false },
    { date: '2026-12-13', ok: false },
  ])('allows logging on $date: $ok', ({ date, ok }) => {
    expect(canLogOn(day(date), TODAY)).toBe(ok);
  });

  it.each([
    { value: '2026-12-10', expected: '2026-12-10' },
    { value: '2026-12-12', expected: '2026-12-12' },
    { value: '2026-12-01', expected: undefined },
    { value: '2026-12-13', expected: undefined },
    { value: 'yesterday', expected: undefined },
    { value: undefined, expected: undefined },
  ])('reads ?day=$value as $expected', ({ value, expected }) => {
    expect(parseLoggableDay(value, TODAY)).toBe(expected);
  });
});
