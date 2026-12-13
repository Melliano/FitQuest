import type { WeightUnit } from '@shared/models/units.models';
import type { SegmentOption } from '@shared/ui/segmented-switch.models';
import { bodyWeightFromInput } from '@shared/util/units';
import type { WelcomeFormValue, WelcomeWeights } from './welcome.models';

export const WELCOME_UNITS: readonly (SegmentOption & { readonly id: WeightUnit })[] = [
  { id: 'kg', label: 'kg' },
  { id: 'lb', label: 'lb' },
  { id: 'st', label: 'st & lb' },
];

export function parseWeightUnit(id: string): WeightUnit | undefined {
  return WELCOME_UNITS.find((u) => u.id === id)?.id;
}

function isWeight(value: number | null): value is number {
  return value !== null && Number.isFinite(value) && value > 0;
}

/** Both weights in kg, or undefined until both are typed in. */
export function toWelcomeWeights(
  form: WelcomeFormValue,
  unit: WeightUnit,
): WelcomeWeights | undefined {
  if (!isWeight(form.current) || !isWeight(form.goal)) {
    return undefined;
  }
  return {
    currentKg: bodyWeightFromInput(form.current, unit),
    goalKg: bodyWeightFromInput(form.goal, unit),
  };
}
