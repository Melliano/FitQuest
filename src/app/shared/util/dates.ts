import type { IsoDate, Weekday } from '@shared/models/iso-date.models';

const ISO_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const WEEKDAYS: readonly Weekday[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

function isIsoDate(value: string): value is IsoDate {
  if (!ISO_PATTERN.test(value)) {
    return false;
  }
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

/** Checks a string from outside the app is a real `yyyy-mm-dd` day. */
export function parseIsoDate(value: string): IsoDate | undefined {
  return isIsoDate(value) ? value : undefined;
}

/** The local calendar day a `Date` falls on. */
export function toIsoDate(date: Date): IsoDate {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const value = `${year}-${month}-${day}`;
  if (!isIsoDate(value)) {
    throw new Error(`Invalid date: ${value}`);
  }
  return value;
}

/** Midday UTC on the day, so adding days never trips over daylight saving. */
function toUtcNoon(day: IsoDate): Date {
  return new Date(`${day}T12:00:00Z`);
}

function fromUtc(date: Date): IsoDate {
  const value = date.toISOString().slice(0, 10);
  if (!isIsoDate(value)) {
    throw new Error(`Invalid date: ${value}`);
  }
  return value;
}

export function addDays(day: IsoDate, days: number): IsoDate {
  const date = toUtcNoon(day);
  date.setUTCDate(date.getUTCDate() + days);
  return fromUtc(date);
}

/** Days from `from` to `to`: 0 for the same day, negative when `to` is earlier. */
export function daysBetween(from: IsoDate, to: IsoDate): number {
  return Math.round((toUtcNoon(to).getTime() - toUtcNoon(from).getTime()) / 86_400_000);
}

export function weekdayOf(day: IsoDate): Weekday {
  const index = (toUtcNoon(day).getUTCDay() + 6) % 7; // Monday = 0
  const weekday = WEEKDAYS[index];
  if (weekday === undefined) {
    throw new Error(`No weekday for ${day}`);
  }
  return weekday;
}

export function weekdays(): readonly Weekday[] {
  return WEEKDAYS;
}

/** The Monday that starts the week `day` is in. */
export function startOfWeek(day: IsoDate): IsoDate {
  return addDays(day, -WEEKDAYS.indexOf(weekdayOf(day)));
}

export function startOfMonth(day: IsoDate): IsoDate {
  return fromUtc(new Date(`${day.slice(0, 7)}-01T12:00:00Z`));
}

export function daysInMonth(day: IsoDate): number {
  const date = toUtcNoon(day);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
}

/** Every day from `from` to `to`, both included. Empty when `to` is before `from`. */
export function dayRange(from: IsoDate, to: IsoDate): readonly IsoDate[] {
  const count = daysBetween(from, to) + 1;
  return Array.from({ length: Math.max(0, count) }, (_, i) => addDays(from, i));
}

/** "Sat 12 Dec". */
export function formatShortDate(day: IsoDate): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(toUtcNoon(day));
}

/** "Sat". */
export function formatWeekday(day: IsoDate): string {
  return new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' }).format(
    toUtcNoon(day),
  );
}

/** "December 2026". */
export function formatMonthYear(day: IsoDate): string {
  return new Intl.DateTimeFormat('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(toUtcNoon(day));
}

/** "Saturday 12 December", for screen readers. */
export function formatLongDate(day: IsoDate): string {
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(toUtcNoon(day));
}

/** "December". */
export function formatMonth(day: IsoDate): string {
  return new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'UTC' }).format(
    toUtcNoon(day),
  );
}

/** "7 Dec". */
export function formatDayMonth(day: IsoDate): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(toUtcNoon(day));
}
