import type { QuestData } from '@core/models/quest.models';
import { round1, runsOf, sum, TARGETS, workoutsBetween } from '@core/quest/rules';
import { plannedRunWeek, runDaysIn, setRunWeek } from '@core/quest/run-plan';
import type { IsoDate } from '@shared/models/iso-date.models';
import { addDays, formatDayMonth, formatLongDate, formatShortDate } from '@shared/util/dates';
import { toPercent } from '@shared/util/format';
import { distanceFromUnit, distanceToUnit, formatDistanceTarget } from '@shared/util/units';
import type { RunDistanceRowVm, RunWeekVm } from '../ui/run-distances.models';

/** The weeks the sheet can step through: this week and this many after it. */
export const RUN_WEEKS_AHEAD = 5;

/** The step for − and +, in the unit shown (0.5 km or 0.5 mi). */
const STEP = 0.5;
/** What + jumps to from "Any", in the unit shown, so a first distance isn't ten taps away. */
const FIRST_KM = 5;
const FIRST_MI = 3;
const FIRST = { km: FIRST_KM, mi: FIRST_MI } as const;
const MAX_KM = 100;
/** Keeps 6.5 / 0.5 from landing a hair under 13 and stepping wrongly. */
const EPSILON = 1e-9;
const DAYS_IN_WEEK = 7;
const SUNDAY = DAYS_IN_WEEK - 1;

/** Weeks changed in the sheet and not saved yet: Monday → km for each run, in order. */
export type RunDrafts = ReadonlyMap<IsoDate, readonly number[]>;

/** The data as it would be with the drafts saved, so a week after a draft follows it. */
export function withDrafts(data: QuestData, drafts: RunDrafts): QuestData {
  return [...drafts].reduce((next, [weekOf, km]) => setRunWeek(next, weekOf, km), data);
}

/** The km for each run in the week, with 0 for a run with no distance. */
export function weekKm(data: QuestData, weekOf: IsoDate): readonly number[] {
  const km = plannedRunWeek(data, weekOf)?.km ?? [];
  return runDaysIn(data, weekOf).map((_, i) => km[i] ?? 0);
}

function ranKm(data: QuestData, day: IsoDate): number {
  return round1(sum(runsOf(workoutsBetween(data, day, day)).map((r) => r.km)));
}

/** A run already gone, or already run today, keeps its distance. */
function isLocked(data: QuestData, day: IsoDate, today: IsoDate): boolean {
  return day < today || ranKm(data, day) > 0;
}

/** The week's km with one run's distance set to `value`, typed or stepped in the unit shown. */
export function withDistance(
  data: QuestData,
  weekOf: IsoDate,
  index: number,
  value: number,
): readonly number[] {
  const unit = data.settings.units.distance;
  const km = Number.isFinite(value)
    ? Math.min(MAX_KM, Math.max(0, distanceFromUnit(value, unit)))
    : 0;
  return weekKm(data, weekOf).map((old, i) => (i === index ? km : old));
}

/** The value − or + gives a run, in the unit shown: the next half step, or "Any" below it. */
export function steppedDistance(data: QuestData, km: number, direction: 1 | -1): number {
  const unit = data.settings.units.distance;
  const shown = distanceToUnit(km, unit);
  if (direction === 1) {
    return shown <= 0 ? FIRST[unit] : Math.floor(shown / STEP + EPSILON) * STEP + STEP;
  }
  const down = Math.ceil(shown / STEP - EPSILON) * STEP - STEP;
  return down < STEP ? 0 : down;
}

function weekTitle(weekOf: IsoDate, thisWeek: IsoDate): string {
  if (weekOf === thisWeek) {
    return 'This week';
  }
  return weekOf === addDays(thisWeek, DAYS_IN_WEEK)
    ? 'Next week'
    : `Week of ${formatDayMonth(weekOf)}`;
}

/** Where the week's distances come from: its own, an earlier week's, or none yet. */
function weekSource(data: QuestData, weekOf: IsoDate): { text: string; isOwn: boolean } {
  const from = plannedRunWeek(data, weekOf)?.weekOf;
  if (from === undefined) {
    return { text: 'No distances yet: any run counts', isOwn: false };
  }
  if (from === weekOf) {
    return { text: 'Set for this week', isOwn: true };
  }
  const which =
    from === addDays(weekOf, -DAYS_IN_WEEK) ? 'last week' : `the week of ${formatDayMonth(from)}`;
  return { text: `Same as ${which} until you change it`, isOwn: false };
}

function toRow(
  data: QuestData,
  day: IsoDate,
  index: number,
  km: number,
  today: IsoDate,
): RunDistanceRowVm {
  const unit = data.settings.units.distance;
  const ran = ranKm(data, day);
  const planned = km > 0 ? formatDistanceTarget(km, unit) : 'Any';
  const locked = isLocked(data, day, today);
  let note: string;
  if (ran > 0) {
    note = km > 0 ? `Done · planned ${planned}` : 'Done';
  } else if (locked) {
    note = 'Not run';
  } else if (day === today) {
    note = 'Today';
  } else {
    note = km > 0 ? 'Run day' : 'Any distance counts';
  }
  return {
    index,
    day: formatShortDate(day),
    note,
    value: ran > 0 ? formatDistanceTarget(ran, unit) : planned,
    input: km > 0 ? distanceToUnit(km, unit) : null,
    isDone: ran > 0,
    isLocked: locked,
    canShorten: km > 0,
    label: `${formatLongDate(day)}, distance in ${unit}`,
  };
}

/**
 * The sheet for the week starting `weekOf`, with the drafts applied: each run's distance, where
 * the week's distances come from, and the week's total against the weekly run goal.
 */
export function toRunWeekVm(
  data: QuestData,
  drafts: RunDrafts,
  weekOf: IsoDate,
  thisWeek: IsoDate,
  today: IsoDate,
): RunWeekVm {
  const shown = withDrafts(data, drafts);
  const unit = shown.settings.units.distance;
  const km = weekKm(shown, weekOf);
  const total = sum(km);
  const goalKm = TARGETS.weekly.runKm;
  const goal = formatDistanceTarget(goalKm, unit);
  const short = goalKm - total;
  const source = weekSource(shown, weekOf);
  return {
    weekOf,
    title: weekTitle(weekOf, thisWeek),
    dates: `${formatDayMonth(weekOf)} – ${formatDayMonth(addDays(weekOf, SUNDAY))}`,
    source: source.text,
    isOwn: source.isOwn,
    unit,
    rows: runDaysIn(shown, weekOf).map((day, i) => toRow(shown, day, i, km[i] ?? 0, today)),
    total: formatDistanceTarget(total, unit),
    goalNote:
      short <= 0
        ? `Covers your weekly goal of ${goal}`
        : `${formatDistanceTarget(short, unit)} short of your weekly goal of ${goal}`,
    goalPercent: toPercent(Math.min(total, goalKm), goalKm),
    isGoalCovered: short <= 0,
    canGoBack: weekOf > thisWeek,
    canGoForward: weekOf < addDays(thisWeek, DAYS_IN_WEEK * RUN_WEEKS_AHEAD),
  };
}
