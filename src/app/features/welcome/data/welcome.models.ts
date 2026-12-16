import type {
  CardioActivity,
  EntryId,
  Exercise,
  LiftSession,
  ReminderSettings,
  StepSettings,
  Theme,
  TimedActivity,
  WeekPlan,
  WeightGoalAim,
} from '@core/models/quest.models';
import type { CheckItem } from '@shared/ui/check-list.models';
import type { DistanceUnit, LiftUnit, WeightUnit } from '@shared/models/units.models';

/** What the weight step's form holds: weights as typed, in kg or pounds. */
export interface WelcomeFormValue {
  readonly current: number | null;
  readonly goal: number | null;
}

/** The weight step, read back in kg as it's saved. */
export interface WelcomeWeights {
  readonly currentKg: number;
  readonly goalKg: number;
}

/** Something to enjoy on the "What do you enjoy?" step: lifting, or one cardio or timed activity. */
export type EnjoyId = 'lifting' | CardioActivity | TimedActivity;

/** Onboarding's answers so far. Nothing is saved until the last step. */
export interface OnboardingDraft {
  readonly bodyWeightUnit: WeightUnit;
  readonly weights: WelcomeWeights | undefined;
  readonly weightGoalAim: WeightGoalAim;
  readonly calorieGoal: number;
  /** What they enjoy, which the suggested week is built from. */
  readonly enjoy: readonly EnjoyId[];
  readonly steps: StepSettings;
  readonly plan: WeekPlan;
  /** The starter exercises kept so far: every one, until some are unticked. */
  readonly exerciseIds: readonly EntryId[];
  /** Exercises typed in on the lifts step. */
  readonly customExercises: readonly Exercise[];
  /** The starter treats kept so far. */
  readonly treatIds: readonly EntryId[];
  readonly liftUnit: LiftUnit;
  readonly distanceUnit: DistanceUnit;
  readonly theme: Theme;
  readonly reminders: ReminderSettings;
}

/** One reminder on the last touches step. */
export interface ReminderRowVm {
  readonly kind: keyof ReminderSettings;
  readonly label: string;
  readonly detail: string;
  readonly on: boolean;
  readonly time: string;
}

/** One lift day's card on the lifts step: "Chest & triceps", "Mon · 3 picked". */
export interface LiftGroupVm {
  readonly session: LiftSession;
  readonly title: string;
  readonly note: string;
  readonly items: readonly CheckItem[];
}

/** The "How fast?" banner: what the chosen pace or date means. */
export interface PacePlanVm {
  readonly head: string;
  readonly main: string;
  readonly sub: string;
}
