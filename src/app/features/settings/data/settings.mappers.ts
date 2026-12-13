import type { QuestData, Theme, UnitSettings } from '@core/models/quest.models';
import type { DistanceUnit, LiftUnit, WeightUnit } from '@shared/models/units.models';
import type { SegmentOption } from '@shared/ui/segmented-switch.models';
import { formatDayMonth } from '@shared/util/dates';
import { formatNumber } from '@shared/util/format';
import {
  formatBodyWeight,
  formatDistance,
  formatLift,
  formatWeightChange,
} from '@shared/util/units';
import type { SettingsVm } from './settings.models';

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

/** The units with one changed, or the same units when `id` isn't one of that kind's options. */
export function changeUnit(
  units: UnitSettings,
  kind: keyof UnitSettings,
  id: string,
): UnitSettings {
  switch (kind) {
    case 'bodyWeight': {
      const unit = BODY_WEIGHT_UNITS.find((u) => u.id === id)?.id;
      return unit ? { ...units, bodyWeight: unit } : units;
    }
    case 'lifts': {
      const unit = LIFT_UNITS.find((u) => u.id === id)?.id;
      return unit ? { ...units, lifts: unit } : units;
    }
    case 'distance': {
      const unit = DISTANCE_UNITS.find((u) => u.id === id)?.id;
      return unit ? { ...units, distance: unit } : units;
    }
  }
}

export function parseTheme(id: string): Theme | undefined {
  return THEMES.find((t) => t.id === id)?.id;
}

/** What the examples on Settings show, in kg and km. */
const EXAMPLE = { bodyKg: 84.6, benchKg: 72.5, runKm: 5.2 } as const;

/** A weekly pace: "0.25 kg" (kg keeps two decimals), or "0.6 lb". */
function formatPace(kgPerWeek: number, unit: WeightUnit): string {
  return unit === 'kg' ? `${formatNumber(kgPerWeek)} kg` : formatWeightChange(kgPerWeek, unit);
}

export function toSettingsVm(data: QuestData): SettingsVm {
  const { units, goalWeightKg, weightGoalAim: aim, plan } = data.settings;
  const sessions = Object.values(plan);
  const runs = sessions.filter((s) => s === 'run').length;
  const rests = sessions.filter((s) => s === 'rest').length;
  const exercises = data.exercises.filter((e) => !e.archived).length;
  const goal = formatBodyWeight(goalWeightKg, units.bodyWeight);
  return {
    bodyWeight: units.bodyWeight,
    lifts: units.lifts,
    distance: units.distance,
    theme: data.settings.theme,
    sounds: data.settings.feedback.sounds,
    vibration: data.settings.feedback.vibration,
    example: `Example: ${formatBodyWeight(EXAMPLE.bodyKg, units.bodyWeight)} · bench ${formatLift(EXAMPLE.benchKg, units.lifts)} · ${formatDistance(EXAMPLE.runKm, units.distance)} run.`,
    links: [
      {
        label: 'Weight goal',
        value:
          aim.by === 'date'
            ? `${goal} by ${formatDayMonth(aim.date)}`
            : `${goal} at ${formatPace(aim.kgPerWeek, units.bodyWeight)} a week`,
        link: '/settings/weight-goal',
      },
      {
        label: 'Weekly plan',
        value: `${sessions.length - runs - rests} lifts · ${runs} runs · ${rests} rest`,
        link: '/today',
      },
      {
        label: 'Treats and prices',
        value: `${data.treats.length} treats`,
        link: '/settings/rewards',
      },
      {
        label: 'My lifts',
        value: `${formatNumber(exercises)} ${exercises === 1 ? 'exercise' : 'exercises'}`,
        link: '/settings/lifts',
      },
    ],
  };
}
