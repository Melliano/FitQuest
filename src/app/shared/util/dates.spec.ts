import {
  addDays,
  dayRange,
  daysBetween,
  daysInMonth,
  formatMonthYear,
  formatShortDate,
  formatWeekday,
  parseIsoDate,
  startOfMonth,
  startOfWeek,
  toIsoDate,
  weekdayOf,
} from './dates';

function day(value: string) {
  const parsed = parseIsoDate(value);
  if (parsed === undefined) {
    throw new Error(`Not a date: ${value}`);
  }
  return parsed;
}

describe('dates', () => {
  describe('parseIsoDate', () => {
    it.each(['2026-12-12', '2024-02-29'])('accepts the real day %s', (value) => {
      expect(parseIsoDate(value)).toBe(value);
    });

    it.each(['2026-13-01', '2025-02-29', '12/12/2026', ''])('rejects %s', (value) => {
      expect(parseIsoDate(value)).toBeUndefined();
    });
  });

  it('reads the local calendar day from a Date', () => {
    expect(toIsoDate(new Date(2026, 11, 12, 23, 59))).toBe('2026-12-12');
  });

  it('adds days across a month and a year end', () => {
    expect(addDays(day('2026-12-31'), 1)).toBe('2027-01-01');
    expect(addDays(day('2026-03-01'), -1)).toBe('2026-02-28');
  });

  it('adds days across the clocks going forward', () => {
    expect(addDays(day('2026-03-28'), 2)).toBe('2026-03-30');
  });

  it('counts the days between two dates', () => {
    expect(daysBetween(day('2026-12-01'), day('2026-12-12'))).toBe(11);
    expect(daysBetween(day('2026-12-12'), day('2026-12-01'))).toBe(-11);
  });

  it.each([
    { date: '2026-12-07', weekday: 'mon' },
    { date: '2026-12-12', weekday: 'sat' },
    { date: '2026-12-13', weekday: 'sun' },
  ])('knows $date is a $weekday', ({ date, weekday }) => {
    expect(weekdayOf(day(date))).toBe(weekday);
  });

  it('starts weeks on Monday, even from a Sunday', () => {
    expect(startOfWeek(day('2026-12-13'))).toBe('2026-12-07');
    expect(startOfWeek(day('2026-12-07'))).toBe('2026-12-07');
  });

  it('finds the start and length of a month', () => {
    expect(startOfMonth(day('2026-12-12'))).toBe('2026-12-01');
    expect(daysInMonth(day('2026-02-10'))).toBe(28);
    expect(daysInMonth(day('2028-02-10'))).toBe(29);
  });

  it('lists every day in a range, both ends included', () => {
    expect(dayRange(day('2026-12-30'), day('2027-01-01'))).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
    ]);
    expect(dayRange(day('2026-12-02'), day('2026-12-01'))).toEqual([]);
  });

  it('formats a short date the British way', () => {
    expect(formatShortDate(day('2026-12-12'))).toBe('Sat 12 Dec');
  });

  it('formats a weekday and a month with its year', () => {
    expect(formatWeekday(day('2026-12-12'))).toBe('Sat');
    expect(formatMonthYear(day('2026-12-12'))).toBe('December 2026');
  });
});
