/** A calendar day in the person's own time zone, written `yyyy-mm-dd`. Made only by `toIsoDate`/`parseIsoDate`. */
export type IsoDate = string & { readonly __brand: 'IsoDate' };

/** Days of the week, Monday first, as the plan and weekly goals count them. */
export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';
