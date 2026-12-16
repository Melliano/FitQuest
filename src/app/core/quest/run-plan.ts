import type { PlannedRunWeek, QuestData } from '@core/models/quest.models';
import type { IsoDate } from '@shared/models/iso-date.models';
import { addDays, startOfWeek } from '@shared/util/dates';
import { sessionsOn } from './plan';

const DAYS_IN_WEEK = 7;

/** The run days in the week starting `weekOf`, in order, by the plan that applies on each day. */
export function runDaysIn(data: QuestData, weekOf: IsoDate): readonly IsoDate[] {
  return Array.from({ length: DAYS_IN_WEEK }, (_, i) => addDays(weekOf, i)).filter((day) =>
    sessionsOn(data.settings, day).some((s) => s.activity === 'run'),
  );
}

/**
 * The distances for the week starting `weekOf`: its own, or else the latest earlier week's, so a
 * week left alone copies the one before. Undefined until any week has distances.
 */
export function plannedRunWeek(data: QuestData, weekOf: IsoDate): PlannedRunWeek | undefined {
  return [...data.runWeeks].reverse().find((week) => week.weekOf <= weekOf);
}

/**
 * The distance planned for `day`'s run, in km. The distances follow the runs in order, so a run
 * moved to another day keeps its distance. Undefined when it isn't a run day or has no distance.
 */
export function plannedKmOn(data: QuestData, day: IsoDate): number | undefined {
  const weekOf = startOfWeek(day);
  const index = runDaysIn(data, weekOf).indexOf(day);
  const km = index < 0 ? undefined : plannedRunWeek(data, weekOf)?.km[index];
  return km === undefined || km <= 0 ? undefined : km;
}

/** Sets the distances for the week starting `weekOf`. Later weeks with none of their own follow. */
export function setRunWeek(data: QuestData, weekOf: IsoDate, km: readonly number[]): QuestData {
  const others = data.runWeeks.filter((week) => week.weekOf !== weekOf);
  const runWeeks = [...others, { weekOf, km }].sort((a, b) => (a.weekOf < b.weekOf ? -1 : 1));
  return { ...data, runWeeks };
}
