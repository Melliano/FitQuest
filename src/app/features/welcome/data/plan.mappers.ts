import type {
  BuiltInActivity,
  EntryId,
  Exercise,
  LiftSession,
  PlanDay,
  WeekPlan,
} from '@core/models/quest.models';
import { dayLabel, isLiftSession, planSummary as summarise } from '@core/quest/activities';
import { exerciseDetail, liftLabel } from '@core/quest/labels';
import { samePlan } from '@core/quest/plan';
import type { Weekday } from '@shared/models/iso-date.models';
import type { SegmentOption } from '@shared/ui/segmented-switch.models';
import type { ValueRow } from '@shared/ui/value-list.models';
import { weekdays } from '@shared/util/dates';
import type { LiftGroupVm } from './welcome.models';

interface PlanPreset extends SegmentOption {
  readonly plan: WeekPlan;
}

/** Ready-made weeks to start from. Any day can still be changed after. */
const REST: PlanDay = [];

function one(activity: BuiltInActivity): PlanDay {
  return [{ activity }];
}

export const PLAN_PRESETS: readonly PlanPreset[] = [
  {
    id: '3-lifts-3-runs',
    label: '3 lifts · 3 runs',
    plan: {
      mon: one('chest-triceps'),
      tue: one('run'),
      wed: one('back-biceps'),
      thu: one('run'),
      fri: one('shoulders-legs'),
      sat: one('run'),
      sun: REST,
    },
  },
  {
    id: '4-lifts-2-runs',
    label: '4 lifts · 2 runs',
    plan: {
      mon: one('chest-triceps'),
      tue: one('back-biceps'),
      wed: one('run'),
      thu: one('shoulders-legs'),
      fri: one('chest-triceps'),
      sat: one('run'),
      sun: REST,
    },
  },
  {
    id: 'runs-only',
    label: 'Runs only',
    plan: {
      mon: one('run'),
      tue: REST,
      wed: one('run'),
      thu: REST,
      fri: one('run'),
      sat: one('run'),
      sun: REST,
    },
  },
  {
    id: 'lifts-only',
    label: 'Lifts only',
    plan: {
      mon: one('chest-triceps'),
      tue: REST,
      wed: one('back-biceps'),
      thu: REST,
      fri: one('shoulders-legs'),
      sat: REST,
      sun: REST,
    },
  },
];

const DAY_NAMES: Readonly<Record<Weekday, string>> = {
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
  sun: 'Sun',
};

/** Moves a day on to the next in `loop` (a day not in it goes to the first). */
function nextDay(day: PlanDay, loop: readonly PlanDay[]): PlanDay {
  const at = loop.findIndex((d) => d[0]?.activity === day[0]?.activity);
  return loop[(at + 1) % loop.length] ?? REST;
}

function isWeekday(id: string): id is Weekday {
  return weekdays().some((d) => d === id);
}

/** The preset this plan matches, or '' once a day has been changed by hand. */
export function presetOf(plan: WeekPlan): string {
  const match = PLAN_PRESETS.find((p) => samePlan(p.plan, plan));
  return match?.id ?? '';
}

export function presetPlan(id: string): WeekPlan | undefined {
  return PLAN_PRESETS.find((p) => p.id === id)?.plan;
}

/**
 * The plan with one day moved on to its next session in `loop` (the lifts and what they enjoy,
 * then rest), or as it was for an unknown day.
 */
export function cycleDay(plan: WeekPlan, id: string, loop: readonly PlanDay[]): WeekPlan {
  return isWeekday(id) ? { ...plan, [id]: nextDay(plan[id], loop) } : plan;
}

/** One row per day: "Mon", "Chest & triceps". Rest days are muted. */
export function toPlanRows(plan: WeekPlan): readonly ValueRow[] {
  return weekdays().map((d) => ({
    id: d,
    label: DAY_NAMES[d],
    value: dayLabel({ activities: [] }, plan[d]),
    tone: plan[d].length === 0 ? 'muted' : 'quest',
  }));
}

/** "3 lifts · 3 runs · 1 rest". */
export function planSummary(plan: WeekPlan): string {
  return summarise({ activities: [] }, plan);
}

/**
 * One card per lift session in the plan, in the order the week first reaches it, listing that
 * session's starter exercises with the kept ones ticked.
 */
export function toLiftGroups(
  plan: WeekPlan,
  exercises: readonly Exercise[],
  picked: readonly EntryId[],
): readonly LiftGroupVm[] {
  const sessions: readonly LiftSession[] = [
    ...new Set(
      weekdays()
        .flatMap((d) => plan[d])
        .map((s) => s.activity)
        .filter(isLiftSession),
    ),
  ];
  return sessions.map((session) => {
    const days = weekdays()
      .filter((d) => plan[d].some((s) => s.activity === session))
      .map((d) => DAY_NAMES[d])
      .join(', ');
    const items = exercises
      .filter((e) => !e.archived && e.sessions.includes(session))
      .map((e) => ({
        id: e.id,
        label: e.name,
        detail: exerciseDetail(e),
        checked: picked.includes(e.id),
      }));
    const count = items.filter((i) => i.checked).length;
    return { session, title: liftLabel(session), note: `${days} · ${count} picked`, items };
  });
}
