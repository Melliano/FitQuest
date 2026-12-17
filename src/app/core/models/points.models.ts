import type { IsoDate } from '@shared/models/iso-date.models';
import type { Redemption } from './quest.models';

/** How often a goal resets. Milestones never do. */
export type GoalPeriod = 'daily' | 'weekly' | 'monthly' | 'milestone';

/** Training goals are green in the design; calorie goals are orange. */
export type GoalTone = 'training' | 'food';

export type GoalIcon =
  | 'run'
  | 'walk'
  | 'cycle'
  | 'swim'
  | 'timed'
  | 'steps'
  | 'lift'
  | 'rest'
  | 'calories'
  | 'scale'
  | 'flag';

/** One goal and how far along it is, before it's formatted for a screen. */
export interface GoalProgress {
  readonly id: string;
  readonly title: string;
  /** What finishing it earns. For runs this grows with the distance. */
  readonly points: number;
  readonly have: number;
  readonly need: number;
  readonly isDone: boolean;
  /** Daily calorie goals only count once the day is over. */
  readonly isPending: boolean;
  /** Can't be done any more (over on calories), so it shows crossed out. */
  readonly isMissed: boolean;
  /** A bonus goal: it earns its points but isn't needed for the period's "all done" bonus. */
  readonly isExtra: boolean;
  readonly detail: string;
  readonly tone: GoalTone;
  readonly icon: GoalIcon;
}

/** A period's goals plus the bonus for finishing them all. */
export interface GoalSet {
  readonly period: GoalPeriod;
  readonly goals: readonly GoalProgress[];
  readonly bonus: number;
  readonly isBonusEarned: boolean;
}

export interface PointsSummary {
  /** Every point ever earned, before treats. Drives the level. */
  readonly earned: number;
  readonly spent: number;
  readonly balance: number;
  readonly level: number;
  readonly pointsIntoLevel: number;
  readonly pointsPerLevel: number;
  /** Days in a row, up to today, with all three daily goals done. */
  readonly streak: number;
}

/** One line of "You'll earn": a goal that logging something would finish or grow. */
export interface PointsLine {
  readonly id: string;
  readonly label: string;
  readonly points: number;
  readonly isMilestone: boolean;
}

export interface PointsPreview {
  readonly lines: readonly PointsLine[];
  readonly total: number;
}

/** Where earned points come from, as the points screen splits them. */
export type PointsSource = 'missions' | 'bonuses' | 'weekly' | 'monthly' | 'milestones';

/** One kind of points: how many, and how many things paid them (bonus days, goals met). */
export interface PointsFromSource {
  readonly source: PointsSource;
  readonly points: number;
  readonly count: number;
}

/** What one day earned: its missions, and the "all done" bonus if it got it. */
export interface DayPoints {
  readonly date: IsoDate;
  readonly missions: number;
  readonly bonus: number;
  readonly total: number;
  /** The day's goals, so a screen can say what paid and what didn't. */
  readonly goals: GoalSet;
}

/** How the balance adds up: earned (by kind and by day) less what treats cost. */
export interface PointsBreakdown {
  readonly earned: number;
  readonly spent: number;
  readonly balance: number;
  /** In a fixed order: missions, bonuses, weekly, monthly, milestones. */
  readonly sources: readonly PointsFromSource[];
  /** Every day from the first entry to today, newest first. */
  readonly days: readonly DayPoints[];
  /** Milestones reached, for "First 5K +250". */
  readonly milestones: readonly GoalProgress[];
  /** Treats redeemed, newest first. */
  readonly redemptions: readonly Redemption[];
}
