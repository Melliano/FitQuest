import type { ActivityId, PlanDay, PlanSession, QuestData } from '@core/models/quest.models';
import { activityInfo, dayLabel } from '@core/quest/activities';
import { goalIconSvg } from '@core/quest/icons';
import { SESSION_POINTS } from '@core/quest/sessions';
import type { Weekday } from '@shared/models/iso-date.models';
import type { PlanDayVm, PlanSessionRowVm } from '../ui/plan-day.models';
import type { WeekPlanDayVm } from '../ui/week-plan.models';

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

function amountText(data: QuestData, session: PlanSession): string | undefined {
  const info = activityInfo(data, session.activity);
  if (info.kind === 'timed') {
    return `${session.amount ?? info.targetMinutes} min`;
  }
  // Cardio has no set distance: it earns per km of what's logged.
  return info.kind === 'cardio' ? 'Any distance' : undefined;
}

function toRow(data: QuestData, session: PlanSession, index: number): PlanSessionRowVm {
  const info = activityInfo(data, session.activity);
  const isTimed = info.kind === 'timed';
  return {
    index,
    name: info.name,
    icon: goalIconSvg(info.icon),
    amount: amountText(data, session),
    canStep: isTimed,
    canStepDown: isTimed && (session.amount ?? info.targetMinutes) > MIN_MINUTES,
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

/** The day with one timed session's minutes a step longer or shorter. */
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
    if (info.kind !== 'timed') {
      return session;
    }
    const minutes = (session.amount ?? info.targetMinutes) + direction * MINUTES_STEP;
    return { ...session, amount: Math.min(MAX_MINUTES, Math.max(MIN_MINUTES, minutes)) };
  });
}

export function withSession(draft: PlanDay, activity: ActivityId): PlanDay {
  return [...draft, { activity }];
}

export function withoutSession(draft: PlanDay, index: number): PlanDay {
  return draft.filter((_, i) => i !== index);
}
