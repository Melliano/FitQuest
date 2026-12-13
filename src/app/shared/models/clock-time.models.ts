/** A time of day, 24-hour `hh:mm` ("21:30"). Made only by `parseClockTime`. */
export type ClockTime = string & { readonly __brand: 'ClockTime' };
