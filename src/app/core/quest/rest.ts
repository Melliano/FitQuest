import type { QuestData } from '@core/models/quest.models';
import type { IsoDate } from '@shared/models/iso-date.models';
import { weekdayOf } from '@shared/util/dates';
import { planOn } from './plan';

/** Whether the plan in force on `day` made it a rest day. */
export function isPlannedRest(data: QuestData, day: IsoDate): boolean {
  return planOn(data.settings, day)[weekdayOf(day)] === 'rest';
}

/**
 * Marks a planned rest day as rested, or takes the mark off again. Days the plan doesn't make
 * rest days are left alone.
 */
export function toggleRestDay(data: QuestData, day: IsoDate): QuestData {
  if (!isPlannedRest(data, day)) {
    return data;
  }
  const restDays = data.restDays.includes(day)
    ? data.restDays.filter((d) => d !== day)
    : [...data.restDays, day];
  return { ...data, restDays };
}
