import type { ClockTime } from '@shared/models/clock-time.models';
import type { IsoDate, Weekday } from '@shared/models/iso-date.models';
import type { DistanceUnit, LiftUnit, WeightUnit } from '@shared/models/units.models';

/** The three lifting sessions in the weekly plan. */
export type LiftSession = 'chest-triceps' | 'back-biceps' | 'shoulders-legs';

/** Cardio you log with a distance and a time. It earns points per km. */
export type CardioActivity = 'run' | 'walk' | 'cycle' | 'swim';

/** Built-in sessions you log by how long they took. They earn flat points at a target time. */
export type TimedActivity = 'yoga' | 'pilates' | 'stretching';

/** An activity the app knows about: a lift day, cardio or a timed session. */
export type BuiltInActivity = LiftSession | CardioActivity | TimedActivity;

/** Any activity: a built-in one, or one the person made (`CustomActivity`), by its id. */
export type ActivityId = BuiltInActivity | EntryId;

/** An activity the person made themselves, logged by time like yoga: "Spin class", 45 min. */
export interface CustomActivity {
  readonly id: EntryId;
  readonly name: string;
  /** The minutes it takes to earn its points. */
  readonly targetMinutes: number;
}

/**
 * One session the plan asks for on a day. `amount` is a timed session's minutes (none uses the
 * activity's target). Cardio has no set distance: it earns per km of what's logged.
 */
export interface PlanSession {
  readonly activity: ActivityId;
  readonly amount?: number | undefined;
}

/** What the plan asks for on one day: any number of sessions. None makes it a rest day. */
export type PlanDay = readonly PlanSession[];

export type Effort = 'easy' | 'steady' | 'all-out';

export type EntryId = string & { readonly __brand: 'EntryId' };

export type Equipment = 'barbell' | 'dumbbells' | 'machine' | 'cable' | 'kettlebell' | 'bodyweight';

/** Weighted exercises track kg × reps (and an estimated 1-rep max); bodyweight ones track reps. */
export type TrackBy = 'weight' | 'reps';

/** One exercise in the person's own list ("My lifts"). */
export interface Exercise {
  readonly id: EntryId;
  readonly name: string;
  /** The plan days it belongs to: logging one of these sessions starts with it. */
  readonly sessions: readonly LiftSession[];
  readonly equipment: Equipment;
  readonly trackBy: TrackBy;
  /** Fills in a new session's sets: 3 × 8. */
  readonly targetSets: number;
  readonly targetReps: number;
  /** How much to add when the target was hit last time. Always kg, like every saved weight. */
  readonly stepKg: number;
  /** Archived exercises leave the list and the picker but keep their history and bests. */
  readonly archived: boolean;
}

/** What the New exercise and Edit screens fill in. */
export type ExerciseDraft = Omit<Exercise, 'id' | 'archived'>;

/** One set done in a lifting session. Bodyweight sets have `kg` 0 (or the extra weight added). */
export interface LiftSet {
  readonly exerciseId: EntryId;
  readonly kg: number;
  readonly reps: number;
}

export type Workout =
  | {
      readonly id: EntryId;
      readonly kind: 'lift';
      readonly date: IsoDate;
      readonly session: LiftSession;
      readonly effort: Effort;
      /** Empty for sessions logged before sets were tracked. */
      readonly sets: readonly LiftSet[];
    }
  | {
      readonly id: EntryId;
      readonly kind: 'cardio';
      readonly date: IsoDate;
      readonly activity: CardioActivity;
      readonly distanceKm: number;
      readonly durationSeconds: number;
      readonly effort: Effort;
    }
  | {
      readonly id: EntryId;
      readonly kind: 'timed';
      readonly date: IsoDate;
      readonly activity: TimedActivity | EntryId;
      readonly minutes: number;
      readonly effort: Effort;
    };

/** One day's step count, typed in. Updating it replaces the day's count. */
export interface StepDay {
  readonly date: IsoDate;
  readonly steps: number;
}

/** The daily steps mission: whether it's on, and the steps a day that earn its points. */
export interface StepSettings {
  readonly on: boolean;
  readonly target: number;
}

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
export type WeekPlan = Readonly<Record<Weekday, PlanDay>>;

/** A plan that was in use until the day before `until`, kept so past days keep their points. */
export interface PastPlan {
  readonly until: IsoDate;
  readonly plan: WeekPlan;
}

/**
 * The distances planned for a week's runs, in km, in the order the runs fall in that week. 0 means
 * no distance: any run counts. A week with none of its own uses the latest week before it that has.
 */
export interface PlannedRunWeek {
  /** The Monday the week starts on. */
  readonly weekOf: IsoDate;
  readonly km: readonly number[];
}

/** How numbers are shown. Data is always saved in kg and km, so changing these changes no history. */
export interface UnitSettings {
  readonly bodyWeight: WeightUnit;
  readonly lifts: LiftUnit;
  readonly distance: DistanceUnit;
}

export type Theme = 'light' | 'dark' | 'system';

/** One daily reminder: whether it's on, and when it goes off. */
export interface Reminder {
  readonly on: boolean;
  readonly time: ClockTime;
}

/** The chime and vibration when you tick things off. Vibration only works in the iPhone app. */
export interface FeedbackSettings {
  readonly sounds: boolean;
  readonly vibration: boolean;
}

/** Local phone reminders. They only fire in the iPhone app. */
export interface ReminderSettings {
  readonly weighIn: Reminder;
  readonly calories: Reminder;
  readonly liftDay: Reminder;
}

/** How the weight goal is aimed at: by a date, or by a weekly pace. */
export type WeightGoalAim =
  | { readonly by: 'date'; readonly date: IsoDate }
  | { readonly by: 'pace'; readonly kgPerWeek: number };

export interface QuestSettings {
  readonly calorieGoal: number;
  readonly startWeightKg: number;
  readonly goalWeightKg: number;
  readonly weightGoalAim: WeightGoalAim;
  readonly units: UnitSettings;
  readonly theme: Theme;
  readonly reminders: ReminderSettings;
  readonly feedback: FeedbackSettings;
  readonly steps: StepSettings;
  /** The plan in use now. */
  readonly plan: WeekPlan;
  /** Earlier plans, oldest first. */
  readonly pastPlans: readonly PastPlan[];
}

/** One set of a lift day being logged: as typed so far (left out while empty), in kg, and ticked. */
export interface SetInProgress {
  readonly kg?: number | undefined;
  readonly reps?: number | undefined;
  readonly isDone: boolean;
}

/**
 * A lift day being logged but not yet completed: kept as each set is typed or ticked, so leaving
 * Log (or closing the app) doesn't lose it. It earns nothing until it's completed.
 */
export interface LiftInProgress {
  readonly date: IsoDate;
  readonly session: LiftSession;
  readonly effort: Effort;
  readonly exercises: readonly {
    readonly exerciseId: EntryId;
    readonly sets: readonly SetInProgress[];
  }[];
}

/** Everything FitQuest keeps. Saved as one document in local storage. */
export interface QuestData {
  readonly settings: QuestSettings;
  /** The person's own exercise list, in the order they see it. */
  readonly exercises: readonly Exercise[];
  readonly workouts: readonly Workout[];
  readonly calories: readonly CalorieDay[];
  readonly weighIns: readonly WeighIn[];
  readonly treats: readonly Treat[];
  readonly redemptions: readonly Redemption[];
  /** Planned rest days the person marked as rested. A rest day only counts once it's marked. */
  readonly restDays: readonly IsoDate[];
  /** Lift days started on Log and not completed yet, at most one a day. */
  readonly liftsInProgress: readonly LiftInProgress[];
  /** Run distances once planned on Today. No longer read; kept so saved data stays valid. */
  readonly runWeeks: readonly PlannedRunWeek[];
  /** Activities the person made themselves, in the order they were made. */
  readonly activities: readonly CustomActivity[];
  /** Step counts, one per day at most. */
  readonly steps: readonly StepDay[];
}

/** What onboarding sets up, saved in one go when it finishes. */
export interface QuestSetup {
  /** Today's weight: the first weigh-in, and the start weight milestones count down from. */
  readonly currentKg: number;
  readonly goalKg: number;
  readonly weightGoalAim: WeightGoalAim;
  readonly calorieGoal: number;
  readonly bodyWeightUnit: WeightUnit;
  readonly plan: WeekPlan;
  /** The exercise list to start with: picked from the starter list and library, or added. */
  readonly exercises: readonly Exercise[];
  /** The treats to keep from the starter list; the rest are dropped. */
  readonly treatIds: readonly EntryId[];
  readonly liftUnit: LiftUnit;
  readonly distanceUnit: DistanceUnit;
  readonly theme: Theme;
  readonly reminders: ReminderSettings;
  readonly steps: StepSettings;
}

/** Something the person logs from the Log or Calories screen, before it's saved. */
export type QuestEntryDraft =
  | {
      readonly kind: 'lift';
      readonly session: LiftSession;
      readonly effort: Effort;
      readonly sets: readonly LiftSet[];
    }
  | {
      readonly kind: 'cardio';
      readonly activity: CardioActivity;
      readonly distanceKm: number;
      readonly durationSeconds: number;
      readonly effort: Effort;
    }
  | {
      readonly kind: 'timed';
      readonly activity: TimedActivity | EntryId;
      readonly minutes: number;
      readonly effort: Effort;
    }
  | { readonly kind: 'steps'; readonly steps: number }
  | { readonly kind: 'calories'; readonly kcal: number }
  | { readonly kind: 'weigh-in'; readonly kg: number };
