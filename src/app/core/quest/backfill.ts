import type { IsoDate } from '@shared/models/iso-date.models';
import { addDays, dayRange, parseIsoDate } from '@shared/util/dates';

/**
 * How far back a missed day can be filled in. Enough to catch a forgotten day or a weekend, and
 * short enough that last month's goals don't keep changing long after the fact.
 */
export const BACKFILL_DAYS = 7;

/** The days that can be logged now, oldest first, ending with today. */
export function loggableDays(today: IsoDate): readonly IsoDate[] {
  return dayRange(addDays(today, -BACKFILL_DAYS), today);
}

export function canLogOn(day: IsoDate, today: IsoDate): boolean {
  return day <= today && day >= addDays(today, -BACKFILL_DAYS);
}

/**
 * The day a link asks for (`?day=2026-12-15`), when it's one that can still be logged. Anything
 * else, a typo or a day too long ago, gives undefined, so the screen opens on today.
 */
export function parseLoggableDay(value: string | undefined, today: IsoDate): IsoDate | undefined {
  const day = value === undefined ? undefined : parseIsoDate(value);
  return day !== undefined && canLogOn(day, today) ? day : undefined;
}
