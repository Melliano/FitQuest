import type { IsoDate, Weekday } from '@shared/models/iso-date.models';

/** The three lifting sessions in the weekly plan. */
export type LiftSession = 'chest-triceps' | 'back-biceps' | 'shoulders-legs';

/** Cardio you log with a distance and a time. Only runs earn points for now. */
export type CardioActivity = 'run' | 'walk' | 'cycle';

/** What the weekly plan asks for on one day. */
export type PlannedSession = LiftSession | 'run' | 'rest';

export type Effort = 'easy' | 'steady' | 'all-out';

export type EntryId = string & { readonly __brand: 'EntryId' };

export type Workout =
  | {
      readonly id: EntryId;
      readonly kind: 'lift';
      readonly date: IsoDate;
      readonly session: LiftSession;
      readonly effort: Effort;
    }
  | {
      readonly id: EntryId;
      readonly kind: 'cardio';
      readonly date: IsoDate;
      readonly activity: CardioActivity;
      readonly distanceKm: number;
      readonly durationSeconds: number;
      readonly effort: Effort;
    };

/** One day's calorie total, typed in from a food app. Updating it replaces the day's total. */
export interface CalorieDay {
  readonly date: IsoDate;
  readonly kcal: number;
}

export interface WeighIn {
  readonly date: IsoDate;
  readonly kg: number;
}

/** A reward the person sets themselves and buys with points. */
export interface Treat {
  readonly id: EntryId;
  readonly title: string;
  readonly cost: number;
}

/** A treat cashed in. Keeps the title and cost it had then, in case the treat changes later. */
export interface Redemption {
  readonly id: EntryId;
  readonly treatId: EntryId;
  readonly title: string;
  readonly cost: number;
  readonly date: IsoDate;
}

/** What each day of the week asks for. */
export type WeekPlan = Readonly<Record<Weekday, PlannedSession>>;

/** A plan that was in use until the day before `until`, kept so past days keep their points. */
export interface PastPlan {
  readonly until: IsoDate;
  readonly plan: WeekPlan;
}

export interface QuestSettings {
  readonly calorieGoal: number;
  readonly startWeightKg: number;
  readonly goalWeightKg: number;
  /** The plan in use now. */
  readonly plan: WeekPlan;
  /** Earlier plans, oldest first. */
  readonly pastPlans: readonly PastPlan[];
}

/** Everything FitQuest keeps. Saved as one document in local storage. */
export interface QuestData {
  readonly settings: QuestSettings;
  readonly workouts: readonly Workout[];
  readonly calories: readonly CalorieDay[];
  readonly weighIns: readonly WeighIn[];
  readonly treats: readonly Treat[];
  readonly redemptions: readonly Redemption[];
}

/** Something the person logs from the Log or Calories screen, before it's saved. */
export type QuestEntryDraft =
  | { readonly kind: 'lift'; readonly session: LiftSession; readonly effort: Effort }
  | {
      readonly kind: 'cardio';
      readonly activity: CardioActivity;
      readonly distanceKm: number;
      readonly durationSeconds: number;
      readonly effort: Effort;
    }
  | { readonly kind: 'calories'; readonly kcal: number }
  | { readonly kind: 'weigh-in'; readonly kg: number };
