import type { DistanceUnit, LiftUnit, WeightUnit } from '@shared/models/units.models';
import { assertNever } from './assert-never';
import { formatNumber, formatOneDecimal } from './format';

/** Everything is saved in kg and km; these turn it into what the person chose to see. */
export const LB_PER_KG = 2.20462;
const LB_PER_STONE = 14;
export const MILES_PER_KM = 0.621371;
const TENTHS = 10;

/** A lift weight: "72.5 kg", "80 kg" (to 0.1 kg) or "160 lb" (whole pounds). */
export function formatLift(kg: number, unit: LiftUnit): string {
  switch (unit) {
    case 'kg':
      return `${formatNumber(Math.round(kg * TENTHS) / TENTHS)} kg`;
    case 'lb':
      return `${formatNumber(Math.round(kg * LB_PER_KG))} lb`;
    default:
      return assertNever(unit);
  }
}

/** A lift weight without its unit, for a column headed with it: "91.8", "202". */
export function formatLiftNumber(kg: number, unit: LiftUnit): string {
  return formatNumber(Math.round(liftToUnit(kg, unit) * TENTHS) / TENTHS);
}

/** A lift weight as a number in the chosen unit, for inputs. */
export function liftToUnit(kg: number, unit: LiftUnit): number {
  return unit === 'kg' ? kg : Math.round(kg * LB_PER_KG);
}

/** A typed lift weight back to kg, as it's saved. */
export function liftFromUnit(value: number, unit: LiftUnit): number {
  return unit === 'kg'
    ? value
    : Math.round((value / LB_PER_KG) * TENTHS * TENTHS) / (TENTHS * TENTHS);
}

/** Body weight: "84.6 kg", "186.5 lb" or "13 st 4.5 lb". */
export function formatBodyWeight(kg: number, unit: WeightUnit): string {
  switch (unit) {
    case 'kg':
      return `${formatOneDecimal(kg)} kg`;
    case 'lb':
      return `${formatOneDecimal(kg * LB_PER_KG)} lb`;
    case 'st': {
      const pounds = Math.round(kg * LB_PER_KG * TENTHS) / TENTHS;
      const stones = Math.floor(pounds / LB_PER_STONE);
      return `${stones} st ${formatOneDecimal(pounds - stones * LB_PER_STONE)} lb`;
    }
    default:
      return assertNever(unit);
  }
}

/** A change in body weight: "0.4 kg", or "0.9 lb" for pounds and for stones. */
export function formatWeightChange(kg: number, unit: WeightUnit): string {
  return unit === 'kg' ? `${formatOneDecimal(kg)} kg` : `${formatOneDecimal(kg * LB_PER_KG)} lb`;
}

/** Body weight as a number to type or chart: kg, or pounds for pounds and for stones. */
export function bodyWeightToInput(kg: number, unit: WeightUnit): number {
  return unit === 'kg' ? kg : Math.round(kg * LB_PER_KG * TENTHS) / TENTHS;
}

/** A typed body weight back to kg, to 0.1 kg, as it's saved. */
export function bodyWeightFromInput(value: number, unit: WeightUnit): number {
  const kg = unit === 'kg' ? value : value / LB_PER_KG;
  return Math.round(kg * TENTHS) / TENTHS;
}

/** "kg", or "lb" for pounds and for stones: what a body weight is typed in. */
export function bodyWeightInputUnit(unit: WeightUnit): 'kg' | 'lb' {
  return unit === 'kg' ? 'kg' : 'lb';
}

/** A distance: "5.2 km" or "3.2 mi". */
export function formatDistance(km: number, unit: DistanceUnit): string {
  return unit === 'km' ? `${formatOneDecimal(km)} km` : `${formatOneDecimal(km * MILES_PER_KM)} mi`;
}
