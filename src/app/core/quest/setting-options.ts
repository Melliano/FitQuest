import type { Equipment, Theme } from '@core/models/quest.models';
import type { DistanceUnit, LiftUnit, WeightUnit } from '@shared/models/units.models';
import type { SegmentOption } from '@shared/ui/segmented-switch.models';

// The choices Settings and onboarding both offer for units and the look.

export const BODY_WEIGHT_UNITS: readonly (SegmentOption & { readonly id: WeightUnit })[] = [
  { id: 'kg', label: 'kg' },
  { id: 'lb', label: 'lb' },
  { id: 'st', label: 'st & lb' },
];
export const LIFT_UNITS: readonly (SegmentOption & { readonly id: LiftUnit })[] = [
  { id: 'kg', label: 'kg' },
  { id: 'lb', label: 'lb' },
];
export const DISTANCE_UNITS: readonly (SegmentOption & { readonly id: DistanceUnit })[] = [
  { id: 'km', label: 'km' },
  { id: 'mi', label: 'miles' },
];
export const THEMES: readonly (SegmentOption & { readonly id: Theme })[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'system', label: 'Match phone' },
];

export function parseTheme(id: string): Theme | undefined {
  return THEMES.find((t) => t.id === id)?.id;
}

export function parseLiftUnit(id: string): LiftUnit | undefined {
  return LIFT_UNITS.find((u) => u.id === id)?.id;
}

export function parseDistanceUnit(id: string): DistanceUnit | undefined {
  return DISTANCE_UNITS.find((u) => u.id === id)?.id;
}

export const EQUIPMENT: readonly (SegmentOption & { readonly id: Equipment })[] = [
  { id: 'barbell', label: 'Barbell' },
  { id: 'dumbbells', label: 'Dumbbells' },
  { id: 'machine', label: 'Machine' },
  { id: 'cable', label: 'Cable' },
  { id: 'kettlebell', label: 'Kettlebell' },
  { id: 'bodyweight', label: 'Bodyweight' },
];

export function parseEquipment(id: string): Equipment | undefined {
  return EQUIPMENT.find((e) => e.id === id)?.id;
}
