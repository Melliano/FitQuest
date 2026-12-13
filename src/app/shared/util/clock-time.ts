import type { ClockTime } from '@shared/models/clock-time.models';

const CLOCK_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

function isClockTime(value: string): value is ClockTime {
  return CLOCK_PATTERN.test(value);
}

/** Checks a string from outside the app (storage, a time input) is a real `hh:mm` time. */
export function parseClockTime(value: string): ClockTime | undefined {
  return isClockTime(value) ? value : undefined;
}

/** For times written in code: throws on a typo, so a bad constant fails at once. */
export function clockTime(value: string): ClockTime {
  const time = parseClockTime(value);
  if (time === undefined) {
    throw new Error(`Not a time of day: ${value}`);
  }
  return time;
}
