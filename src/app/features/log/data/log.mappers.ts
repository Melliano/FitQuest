import type { PointsPreview } from '@core/models/points.models';
import type {
  ActivityId,
  LiftSession,
  LiftSet,
  PlanSession,
  QuestData,
  QuestEntryDraft,
  UnitSettings,
} from '@core/models/quest.models';
import { loggableDays } from '@core/quest/backfill';
import {
  dayLabel,
  isBuiltInActivity,
  isCardioActivity,
  isLiftSession,
} from '@core/quest/activities';
import { targetMinutes } from '@core/quest/sessions';
import { sessionsOn } from '@core/quest/plan';
import { plannedKmOn } from '@core/quest/run-plan';
import type { IsoDate } from '@shared/models/iso-date.models';
import type { DayPickerDayVm } from '@shared/ui/day-picker.models';
import { formatLongDate, formatShortDate } from '@shared/util/dates';
import { formatPoints, parseDuration } from '@shared/util/format';
import {
  bodyWeightFromInput,
  distanceFromUnit,
  distanceToUnit,
  formatDistanceTarget,
} from '@shared/util/units';
import type { LogFields, LogFormValue, LogOption, PointsPreviewVm } from './log.models';

export function fieldsFor(option: LogOption): LogFields {
  const simple: readonly LogFields[] = ['steps', 'calories', 'weigh-in'];
  const field = simple.find((f) => f === option);
  if (field) {
    return field;
  }
  if (isLiftSession(option)) {
    return 'lift';
  }
  return isCardioActivity(option) ? 'cardio' : 'timed';
}

/** The plan day an option logs, if it's a lift. */
export function liftSessionOf(option: LogOption): LiftSession | undefined {
  return isLiftSession(option) ? option : undefined;
}

/**
 * The `?activity=` a screen opens Log with (a mission on Today, or Add a session), as an option to
 * pick: a built-in activity, one of the person's own, steps, calories or a weigh-in. Undefined when
 * there is none or it isn't one, so Log opens as it would from the tab.
 */
export function parseLogOption(
  data: Pick<QuestData, 'activities'>,
  value: string | undefined,
): LogOption | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (value === 'steps' || value === 'calories' || value === 'weigh-in') {
    return value;
  }
  if (isBuiltInActivity(value)) {
    return value;
  }
  return data.activities.find((a) => a.id === value)?.id;
}

function isPositive(value: number | null): value is number {
  return value !== null && Number.isFinite(value) && value > 0;
}

/**
 * The entry the form describes, or undefined while it's incomplete or not valid. A lift carries
 * the sets ticked on its exercise cards, which may be none. Distances and weights are typed in the
 * units chosen in Settings and saved in km and kg.
 */
export function toDraft(
  form: LogFormValue,
  units: UnitSettings,
  sets: readonly LiftSet[] = [],
): QuestEntryDraft | undefined {
  const { option } = form;
  if (option === 'steps') {
    return isPositive(form.steps) ? { kind: 'steps', steps: Math.round(form.steps) } : undefined;
  }
  if (option === 'calories') {
    return isPositive(form.kcal) ? { kind: 'calories', kcal: Math.round(form.kcal) } : undefined;
  }
  if (option === 'weigh-in') {
    return isPositive(form.weight)
      ? { kind: 'weigh-in', kg: bodyWeightFromInput(form.weight, units.bodyWeight) }
      : undefined;
  }
  return activityDraft(form, option, units, sets);
}

/** A session of `activity`: a lift day with its sets, cardio with a distance and time, or minutes. */
function activityDraft(
  form: LogFormValue,
  activity: ActivityId,
  units: UnitSettings,
  sets: readonly LiftSet[],
): QuestEntryDraft | undefined {
  if (isLiftSession(activity)) {
    return { kind: 'lift', session: activity, effort: form.effort, sets };
  }
  if (isCardioActivity(activity)) {
    const seconds = parseDuration(form.time);
    return isPositive(form.distance) && seconds !== undefined && seconds > 0
      ? {
          kind: 'cardio',
          activity,
          distanceKm: distanceFromUnit(form.distance, units.distance),
          durationSeconds: seconds,
          effort: form.effort,
        }
      : undefined;
  }
  return isPositive(form.minutes) && !isBuiltInLiftOrCardio(activity)
    ? { kind: 'timed', activity, minutes: Math.round(form.minutes), effort: form.effort }
    : undefined;
}

export function toPointsPreviewVm(preview: PointsPreview): PointsPreviewVm {
  return {
    lines: preview.lines.map((line) => ({
      id: line.id,
      label: line.label,
      points: formatPoints(line.points),
      isMilestone: line.isMilestone,
    })),
    total: `${formatPoints(preview.total)} pts`,
  };
}

/** The days a session can be logged for: the last week and today. Planned days missed stand out. */
export function toLogDays(data: QuestData, today: IsoDate): readonly DayPickerDayVm[] {
  return loggableDays(today).map((date) => {
    const isToday = date === today;
    const planned = sessionsOn(data.settings, date);
    const logged = data.workouts.some((w) => w.date === date);
    let state: DayPickerDayVm['state'];
    if (logged) {
      state = 'logged';
    } else {
      state = !isToday && planned.length > 0 ? 'missing' : 'open';
    }
    return {
      date,
      label: isToday ? 'Today' : formatShortDate(date).charAt(0),
      number: String(Number(date.slice(8))),
      state,
      description: `${isToday ? 'Today, ' : ''}${formatLongDate(date)}, ${dayLabel(data, planned).toLowerCase()}${
        logged ? ', logged' : ''
      }`,
    };
  });
}

/** What logging for an earlier `day` means, shown above the form. Nothing for today. */
export function toDayNote(
  data: QuestData,
  day: IsoDate,
  today: IsoDate,
): { readonly title: string; readonly detail: string } | undefined {
  if (day === today) {
    return undefined;
  }
  const name = formatShortDate(day);
  const planned = dayLabel(data, sessionsOn(data.settings, day)).toLowerCase();
  const logged = data.workouts.some((w) => w.date === day);
  return {
    title: `Logging for ${name}`,
    detail: logged
      ? `The plan was ${planned}. A session's already logged that day: this one counts too, up to 2 sessions a day.`
      : `The plan was ${planned}. It counts for ${name}, as if you'd logged it on time.`,
  };
}

/** The session of `activity` planned on `day`, if there is one. */
function plannedOf(data: QuestData, day: IsoDate, activity: ActivityId): PlanSession | undefined {
  return sessionsOn(data.settings, day).find((s) => s.activity === activity);
}

/**
 * The distance planned for `day`'s session of `activity` (the run plan's, for a run), in the units
 * it's typed in, to fill in cardio.
 */
export function plannedDistanceInput(
  data: QuestData,
  day: IsoDate,
  activity: ActivityId,
): number | null {
  const planned = plannedOf(data, day, activity);
  const km = activity === 'run' ? plannedKmOn(data, day) : planned?.amount;
  return km === undefined ? null : distanceToUnit(km, data.settings.units.distance);
}

/** The minutes a timed session earns its points at: the plan's for the day, or the activity's. */
export function plannedMinutesInput(data: QuestData, day: IsoDate, activity: ActivityId): number {
  return targetMinutes(data, plannedOf(data, day, activity), activity);
}

/** Shown over a run when the run plan has a distance for `day`, as that's what's filled in. */
export function toRunPlanNote(
  data: QuestData,
  day: IsoDate,
): { readonly title: string; readonly detail: string } | undefined {
  const km = plannedKmOn(data, day);
  return km === undefined
    ? undefined
    : {
        title: `Your run plan says ${formatDistanceTarget(km, data.settings.units.distance)}`,
        detail: 'It’s filled in: change it to what you actually ran.',
      };
}

function isBuiltInLiftOrCardio(activity: ActivityId): boolean {
  return isLiftSession(activity) || isCardioActivity(activity);
}
