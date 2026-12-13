import type { IsoDate } from '@shared/models/iso-date.models';
import { addDays, dayRange } from '@shared/util/dates';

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
