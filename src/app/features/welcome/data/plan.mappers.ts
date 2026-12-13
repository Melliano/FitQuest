import type {
  EntryId,
  Exercise,
  LiftSession,
  PlannedSession,
  WeekPlan,
} from '@core/models/quest.models';
import { exerciseDetail, liftLabel, planLabel } from '@core/quest/labels';
import type { Weekday } from '@shared/models/iso-date.models';
import type { SegmentOption } from '@shared/ui/segmented-switch.models';
import type { ValueRow } from '@shared/ui/value-list.models';
import { weekdays } from '@shared/util/dates';
import type { LiftGroupVm } from './welcome.models';

interface PlanPreset extends SegmentOption {
  readonly plan: WeekPlan;
}

/** Ready-made weeks to start from. Any day can still be changed after. */
export const PLAN_PRESETS: readonly PlanPreset[] = [
  {
    id: '3-lifts-3-runs',
    label: '3 lifts · 3 runs',
    plan: {
      mon: 'chest-triceps',
      tue: 'run',
      wed: 'back-biceps',
      thu: 'run',
      fri: 'shoulders-legs',
      sat: 'run',
      sun: 'rest',
    },
  },
  {
    id: '4-lifts-2-runs',
    label: '4 lifts · 2 runs',
    plan: {
      mon: 'chest-triceps',
      tue: 'back-biceps',
      wed: 'run',
      thu: 'shoulders-legs',
      fri: 'chest-triceps',
      sat: 'run',
      sun: 'rest',
    },
  },
  {
    id: 'runs-only',
    label: 'Runs only',
    plan: { mon: 'run', tue: 'rest', wed: 'run', thu: 'rest', fri: 'run', sat: 'run', sun: 'rest' },
  },
  {
    id: 'lifts-only',
    label: 'Lifts only',
    plan: {
      mon: 'chest-triceps',
      tue: 'rest',
      wed: 'back-biceps',
      thu: 'rest',
      fri: 'shoulders-legs',
      sat: 'rest',
      sun: 'rest',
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

/** Tapping a day moves it along this loop. */
const NEXT_SESSION: Readonly<Record<PlannedSession, PlannedSession>> = {
  'chest-triceps': 'back-biceps',
  'back-biceps': 'shoulders-legs',
  'shoulders-legs': 'run',
  run: 'rest',
  rest: 'chest-triceps',
};

function isWeekday(id: string): id is Weekday {
  return weekdays().some((d) => d === id);
}

function isLift(session: PlannedSession): session is LiftSession {
  return session !== 'run' && session !== 'rest';
}

/** The preset this plan matches, or '' once a day has been changed by hand. */
export function presetOf(plan: WeekPlan): string {
  const match = PLAN_PRESETS.find((p) => weekdays().every((d) => p.plan[d] === plan[d]));
  return match?.id ?? '';
}

export function presetPlan(id: string): WeekPlan | undefined {
  return PLAN_PRESETS.find((p) => p.id === id)?.plan;
}

/** The plan with one day moved on to its next session, or as it was for an unknown day. */
export function cycleDay(plan: WeekPlan, id: string): WeekPlan {
  return isWeekday(id) ? { ...plan, [id]: NEXT_SESSION[plan[id]] } : plan;
}

/** One row per day: "Mon", "Chest & triceps". Rest days are muted. */
export function toPlanRows(plan: WeekPlan): readonly ValueRow[] {
  return weekdays().map((d) => ({
    id: d,
    label: DAY_NAMES[d],
    value: planLabel(plan[d]),
    tone: plan[d] === 'rest' ? 'muted' : 'quest',
  }));
}

/** "3 lifts · 3 runs · 1 rest". */
export function planSummary(plan: WeekPlan): string {
  const sessions = weekdays().map((d) => plan[d]);
  const lifts = sessions.filter(isLift).length;
  const runs = sessions.filter((s) => s === 'run').length;
  const rests = sessions.length - lifts - runs;
  return `${lifts} ${lifts === 1 ? 'lift' : 'lifts'} · ${runs} ${runs === 1 ? 'run' : 'runs'} · ${rests} rest`;
}

/** The kept exercises with this one ticked or unticked. Unknown ids change nothing. */
export function toggleExercise(
  picked: readonly EntryId[],
  exercises: readonly Exercise[],
  id: string,
): readonly EntryId[] {
  const exercise = exercises.find((e) => e.id === id);
  if (!exercise) {
    return picked;
  }
  return picked.includes(exercise.id)
    ? picked.filter((i) => i !== exercise.id)
    : [...picked, exercise.id];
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
  const sessions = [
    ...new Set(
      weekdays()
        .map((d) => plan[d])
        .filter(isLift),
    ),
  ];
  return sessions.map((session) => {
    const days = weekdays()
      .filter((d) => plan[d] === session)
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
