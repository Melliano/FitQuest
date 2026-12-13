import type { WeightGoalAim } from '@core/models/quest.models';
import type { WeightUnit } from '@shared/models/units.models';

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

/** Onboarding's answers so far. Nothing is saved until the last step. */
export interface OnboardingDraft {
  readonly bodyWeightUnit: WeightUnit;
  readonly weights: WelcomeWeights | undefined;
  readonly weightGoalAim: WeightGoalAim;
  readonly calorieGoal: number;
}

/** The "How fast?" banner: what the chosen pace or date means. */
export interface PacePlanVm {
  readonly head: string;
  readonly main: string;
  readonly sub: string;
}
