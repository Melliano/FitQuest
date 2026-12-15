import type { IsoDate } from '@shared/models/iso-date.models';

/** A Monday–Sunday week or a calendar month of weigh-ins, next to its calories. */
export interface WeightPeriod {
  /** The week's Monday, or the 1st of the month. */
  readonly start: IsoDate;
  readonly averageKg: number;
  /** Against the period before. Undefined when that one had no weigh-ins. */
  readonly changeKg: number | undefined;
  readonly weighIns: number;
  /** Average of the calorie totals logged that week. Undefined when none were. */
  readonly averageKcal: number | undefined;
  readonly withinDays: number;
  readonly loggedDays: number;
}

/** One day in the weight history. */
export interface WeightDay {
  readonly date: IsoDate;
  /** Undefined on a day without a weigh-in. */
  readonly kg: number | undefined;
  /** Since the weigh-in before this one, whichever day that was. */
  readonly changeKg: number | undefined;
  readonly trendKg: number | undefined;
  /** Lighter than each of the 10 weigh-ins before it. */
  readonly isLow: boolean;
}

/** Where the trend says the goal weight will be reached, if it's moving the right way. */
export type WeightProjection =
  | { readonly kind: 'reached' }
  | { readonly kind: 'not-enough-data' }
  /** Flat or moving away from the goal. */
  | { readonly kind: 'not-moving' }
  | {
      readonly kind: 'on-the-way';
      readonly date: IsoDate;
      /** At a quarter faster and a quarter slower than the current pace. */
      readonly earliest: IsoDate;
      readonly latest: IsoDate;
    };

/** What the weight goal's aim asks for, given the trend. */
export interface WeightGoalPlan {
  readonly kgPerWeek: number;
  /** Roughly how far below what you burn, a day, that pace means. */
  readonly kcalPerDay: number;
  readonly date: IsoDate;
}

/** The weight in a line, for the cards on Today and Goals. */
export interface WeightSummary {
  /** "84.8 kg". */
  readonly trend: string;
  /** "▼ 0.4 kg a week", or undefined before there's a pace. */
  readonly pace: string | undefined;
  /** "80.0 kg by ~7 Mar", "Goal reached", or undefined. */
  readonly projection: string | undefined;
}
