import type { ActivityId, PlanDay, PlanSession, QuestData } from '@core/models/quest.models';
import { activityInfo, dayLabel, isCardioActivity } from '@core/quest/activities';
import { goalIconSvg } from '@core/quest/icons';
import { SESSION_POINTS } from '@core/quest/sessions';
import type { Weekday } from '@shared/models/iso-date.models';
import { distanceFromUnit, formatDistanceTarget } from '@shared/util/units';
import type { PlanDayVm, PlanSessionRowVm } from '../ui/plan-day.models';
import type { WeekPlanDayVm } from '../ui/week-plan.models';
import { steppedDistance } from './run-distances.mappers';

/** − and + on a timed session move it this many minutes, between these bounds. */
const MINUTES_STEP = 5;
const MIN_MINUTES = 5;
const MAX_MINUTES = 180;
/** "Mon" from "Monday". */
const SHORT_DAY = 3;

const DAY_TITLES: Readonly<Record<Weekday, string>> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
};

/** Choices for how long a new activity of one's own takes to earn its points. */
export const OWN_ACTIVITY_MINUTES = [
  { id: '20', label: '20 min' },
  { id: '30', label: '30 min' },
  { id: '45', label: '45 min' },
  { id: '60', label: '60 min' },
] as const;

/** Runs take their distance from Run distances, so only other cardio has one here. */
function hasDistance(activity: ActivityId): boolean {
  return isCardioActivity(activity) && activity !== 'run';
}

function amountText(data: QuestData, session: PlanSession): string | undefined {
  const info = activityInfo(data, session.activity);
  if (info.kind === 'timed') {
    return `${session.amount ?? info.targetMinutes} min`;
  }
  if (session.activity === 'run') {
    return 'Set in Run distances';
  }
  if (info.kind === 'cardio') {
    return session.amount === undefined
      ? 'Any distance'
      : formatDistanceTarget(session.amount, data.settings.units.distance);
  }
  return undefined;
}

function toRow(data: QuestData, session: PlanSession, index: number): PlanSessionRowVm {
  const info = activityInfo(data, session.activity);
  const isTimed = info.kind === 'timed';
  return {
    index,
    name: info.name,
    icon: goalIconSvg(info.icon),
    amount: amountText(data, session),
    canStep: isTimed || hasDistance(session.activity),
    canStepDown: isTimed
      ? (session.amount ?? info.targetMinutes) > MIN_MINUTES
      : session.amount !== undefined,
  };
}

/**
 * The sheet for one weekday, showing `draft` (its sessions as edited so far), with the other days
 * it can still swap with.
 */
export function toPlanDayVm(
  data: QuestData,
  weekday: Weekday,
  draft: PlanDay,
  week: readonly WeekPlanDayVm[],
): PlanDayVm {
  const paid = SESSION_POINTS.paidPerDay;
  return {
    title: DAY_TITLES[weekday],
    rows: draft.map((session, index) => toRow(data, session, index)),
    isRest: draft.length === 0,
    warning: draft.length > paid ? `Only ${paid} sessions a day earn points` : undefined,
    swapWith: week
      .filter((d) => d.canMove && d.weekday !== weekday)
      .map((d) => ({
        weekday: d.weekday,
        label: `${DAY_TITLES[d.weekday].slice(0, SHORT_DAY)} · ${dayLabel(data, data.settings.plan[d.weekday])}`,
      })),
  };
}

/** The day with one session's minutes, or distance in the unit shown, a step longer or shorter. */
export function steppedAmount(
  data: QuestData,
  draft: PlanDay,
  index: number,
  direction: 1 | -1,
): PlanDay {
  return draft.map((session, i) => {
    if (i !== index) {
      return session;
    }
    const info = activityInfo(data, session.activity);
    if (info.kind === 'timed') {
      const minutes = (session.amount ?? info.targetMinutes) + direction * MINUTES_STEP;
      return { ...session, amount: Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, minutes)) };
    }
    if (!hasDistance(session.activity)) {
      return session;
    }
    const shown = steppedDistance(data, session.amount ?? 0, direction);
    const km = distanceFromUnit(shown, data.settings.units.distance);
    return km > 0 ? { ...session, amount: km } : { activity: session.activity };
  });
}

export function withSession(draft: PlanDay, activity: ActivityId): PlanDay {
  return [...draft, { activity }];
}

export function withoutSession(draft: PlanDay, index: number): PlanDay {
  return draft.filter((_, i) => i !== index);
}
