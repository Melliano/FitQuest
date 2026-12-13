import type { WeightUnit } from '@shared/models/units.models';
import { formatNumber } from '@shared/util/format';
import { formatWeightChange } from '@shared/util/units';

/** The paces to choose from, in kg a week. */
export const PACES: readonly { readonly kgPerWeek: number; readonly label: string }[] = [
  { kgPerWeek: 0.25, label: 'Steady' },
  { kgPerWeek: 0.5, label: 'Moderate' },
  { kgPerWeek: 0.75, label: 'Faster' },
];
/** A pace: "0.25 kg" (kg keeps two decimals), or "0.6 lb". */
export function paceText(kgPerWeek: number, unit: WeightUnit): string {
  return unit === 'kg' ? `${formatNumber(kgPerWeek)} kg` : formatWeightChange(kgPerWeek, unit);
}

/** "0.25 kg · Moderate": the pace choices, in the person's unit. */
export function paceOptions(
  unit: WeightUnit,
): readonly { readonly id: string; readonly label: string }[] {
  return PACES.map((p) => ({
    id: String(p.kgPerWeek),
    label: `${paceText(p.kgPerWeek, unit)} · ${p.label}`,
  }));
}
