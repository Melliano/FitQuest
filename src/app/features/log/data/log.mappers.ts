import type { PointsPreview } from '@core/models/points.models';
import type {
  LiftSession,
  LiftSet,
  QuestData,
  QuestEntryDraft,
  UnitSettings,
} from '@core/models/quest.models';
import { loggableDays } from '@core/quest/backfill';
import { planLabel } from '@core/quest/labels';
import { planOn } from '@core/quest/plan';
import { plannedKmOn } from '@core/quest/run-plan';
import type { IsoDate } from '@shared/models/iso-date.models';
import type { DayPickerDayVm } from '@shared/ui/day-picker.models';
import { formatLongDate, formatShortDate, weekdayOf } from '@shared/util/dates';
import { assertNever } from '@shared/util/assert-never';
import { formatPoints, parseDuration } from '@shared/util/format';
import {
  bodyWeightFromInput,
  distanceFromUnit,
  distanceToUnit,
  formatDistanceTarget,
} from '@shared/util/units';
import type { LogFields, LogFormValue, LogOption, PointsPreviewVm } from './log.models';

export function fieldsFor(option: LogOption): LogFields {
  switch (option) {
    case 'run':
    case 'walk':
    case 'cycle':
      return 'cardio';
    case 'chest-triceps':
    case 'back-biceps':
    case 'shoulders-legs':
      return 'lift';
    case 'calories':
      return 'calories';
    case 'weigh-in':
      return 'weigh-in';
    default:
      return assertNever(option);
  }
}

/** The plan day an option logs, if it's a lift. */
export function liftSessionOf(option: LogOption): LiftSession | undefined {
  switch (option) {
    case 'chest-triceps':
    case 'back-biceps':
    case 'shoulders-legs':
      return option;
    case 'run':
    case 'walk':
    case 'cycle':
    case 'calories':
    case 'weigh-in':
      return undefined;
    default:
      return assertNever(option);
  }
}

/**
 * The `?activity=` a screen opens Log with (a mission on Today), as an option to pick; undefined
 * when there is none or it isn't one, so Log opens as it would from the tab.
 */
export function parseLogOption(value: string | undefined): LogOption | undefined {
  switch (value) {
    case 'run':
    case 'chest-triceps':
    case 'back-biceps':
    case 'shoulders-legs':
    case 'walk':
    case 'cycle':
    case 'calories':
    case 'weigh-in':
      return value;
    case undefined:
    default:
      return undefined;
  }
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
  switch (option) {
    case 'run':
    case 'walk':
    case 'cycle': {
      const seconds = parseDuration(form.time);
      return isPositive(form.distance) && seconds !== undefined && seconds > 0
        ? {
            kind: 'cardio',
            activity: option,
            distanceKm: distanceFromUnit(form.distance, units.distance),
            durationSeconds: seconds,
            effort: form.effort,
          }
        : undefined;
    }
    case 'chest-triceps':
    case 'back-biceps':
    case 'shoulders-legs':
      return { kind: 'lift', session: option, effort: form.effort, sets };
    case 'calories':
      return isPositive(form.kcal) ? { kind: 'calories', kcal: Math.round(form.kcal) } : undefined;
    case 'weigh-in':
      return isPositive(form.weight)
        ? { kind: 'weigh-in', kg: bodyWeightFromInput(form.weight, units.bodyWeight) }
        : undefined;
    default:
      return assertNever(option);
  }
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
    const planned = planOn(data.settings, date)[weekdayOf(date)];
    const logged = data.workouts.some((w) => w.date === date);
    let state: DayPickerDayVm['state'];
    if (logged) {
      state = 'logged';
    } else {
      state = !isToday && planned !== 'rest' ? 'missing' : 'open';
    }
    return {
      date,
      label: isToday ? 'Today' : formatShortDate(date).charAt(0),
      number: String(Number(date.slice(8))),
      state,
      description: `${isToday ? 'Today, ' : ''}${formatLongDate(date)}, ${planLabel(planned).toLowerCase()}${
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
  const planned = planLabel(planOn(data.settings, day)[weekdayOf(day)]).toLowerCase();
  const logged = data.workouts.some((w) => w.date === day);
  return {
    title: `Logging for ${name}`,
    detail: logged
      ? `The plan was ${planned}. A session's already logged that day: this one is saved too, but a day earns its session points once.`
      : `The plan was ${planned}. It counts for ${name}, as if you'd logged it on time.`,
  };
}

/** The run plan's distance for `day`, in the units it's typed in, to fill in a run. */
export function plannedDistanceInput(data: QuestData, day: IsoDate): number | null {
  const km = plannedKmOn(data, day);
  return km === undefined ? null : distanceToUnit(km, data.settings.units.distance);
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
