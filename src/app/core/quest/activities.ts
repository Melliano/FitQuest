import type {
  ActivityId,
  BuiltInActivity,
  CardioActivity,
  CustomActivity,
  EntryId,
  LiftSession,
  PlanDay,
  QuestData,
  TimedActivity,
  WeekPlan,
} from '@core/models/quest.models';
import { weekdays } from '@shared/util/dates';
import type { GoalIcon } from '@core/models/points.models';

/** How an activity is logged and scored: sets on a lift day, km for cardio, minutes for the rest. */
export type ActivityKind = 'lift' | 'cardio' | 'timed';

/** What the app shows and scores for one activity. */
export interface ActivityInfo {
  readonly id: ActivityId;
  readonly kind: ActivityKind;
  /** "Chest & triceps", "Yoga", "Spin class". */
  readonly name: string;
  /** The short tag in the week strip: "Chest\nTris", "Yoga". */
  readonly tag: string;
  readonly icon: GoalIcon;
  /** A timed session's minutes to earn its points, when the plan doesn't say. */
  readonly targetMinutes: number;
}

/** A timed session earns its points at this many minutes, unless the plan or activity says. */
export const DEFAULT_TARGET_MINUTES = 30;

const BUILT_IN: Readonly<Record<BuiltInActivity, Omit<ActivityInfo, 'id' | 'targetMinutes'>>> = {
  'chest-triceps': { kind: 'lift', name: 'Chest & triceps', tag: 'Chest\nTris', icon: 'lift' },
  'back-biceps': { kind: 'lift', name: 'Back & biceps', tag: 'Back\nBis', icon: 'lift' },
  'shoulders-legs': { kind: 'lift', name: 'Shoulders & legs', tag: 'Shldrs\nLegs', icon: 'lift' },
  run: { kind: 'cardio', name: 'Run', tag: 'Run', icon: 'run' },
  walk: { kind: 'cardio', name: 'Walk', tag: 'Walk', icon: 'walk' },
  cycle: { kind: 'cardio', name: 'Cycle', tag: 'Cycle', icon: 'cycle' },
  swim: { kind: 'cardio', name: 'Swim', tag: 'Swim', icon: 'swim' },
  yoga: { kind: 'timed', name: 'Yoga', tag: 'Yoga', icon: 'timed' },
  pilates: { kind: 'timed', name: 'Pilates', tag: 'Pilates', icon: 'timed' },
  stretching: { kind: 'timed', name: 'Stretching', tag: 'Stretch', icon: 'timed' },
};

/** The built-in activities, in the order pickers list them. */
export const LIFT_ACTIVITIES: readonly LiftSession[] = [
  'chest-triceps',
  'back-biceps',
  'shoulders-legs',
];
export const CARDIO_ACTIVITIES: readonly CardioActivity[] = ['run', 'walk', 'cycle', 'swim'];
export const TIMED_ACTIVITIES: readonly TimedActivity[] = ['yoga', 'pilates', 'stretching'];

export function isBuiltInActivity(id: string): id is BuiltInActivity {
  return id in BUILT_IN;
}

export function isLiftSession(id: string): id is LiftSession {
  return LIFT_ACTIVITIES.some((a) => a === id);
}

export function isCardioActivity(id: string): id is CardioActivity {
  return CARDIO_ACTIVITIES.some((a) => a === id);
}

function customInfo(activity: CustomActivity): ActivityInfo {
  return {
    id: activity.id,
    kind: 'timed',
    name: activity.name,
    tag: activity.name,
    icon: 'timed',
    targetMinutes: activity.targetMinutes,
  };
}

/**
 * What `id` is. One of the person's own activities that's since gone shows as a plain timed
 * "Activity", so its old sessions still read sensibly.
 */
export function activityInfo(data: Pick<QuestData, 'activities'>, id: ActivityId): ActivityInfo {
  if (isBuiltInActivity(id)) {
    return { id, ...BUILT_IN[id], targetMinutes: DEFAULT_TARGET_MINUTES };
  }
  const own = data.activities.find((a) => a.id === id);
  return own
    ? customInfo(own)
    : {
        id,
        kind: 'timed',
        name: 'Activity',
        tag: 'Activity',
        icon: 'timed',
        targetMinutes: DEFAULT_TARGET_MINUTES,
      };
}

/** "Run + Yoga", or "Rest" for a day with nothing planned. */
export function dayLabel(data: Pick<QuestData, 'activities'>, day: PlanDay): string {
  return day.length === 0
    ? 'Rest'
    : day.map((s) => activityInfo(data, s.activity).name).join(' + ');
}

/**
 * The week strip's tag: a session's own two-line tag ("Chest\nTris"), "Run\n+ Yoga" for two, or
 * "Run\n+ 2 more". "Rest" for none.
 */
export function dayTag(data: Pick<QuestData, 'activities'>, day: PlanDay): string {
  const [first, ...rest] = day.map((s) => activityInfo(data, s.activity));
  if (first === undefined) {
    return 'Rest';
  }
  if (rest.length === 0) {
    return first.tag;
  }
  const firstLine = first.tag.split('\n')[0] ?? first.tag;
  const more = rest.length === 1 ? (rest[0]?.tag.split('\n')[0] ?? '') : `${rest.length} more`;
  return `${firstLine}\n+ ${more}`;
}

const PLURALS: Readonly<Partial<Record<ActivityId, string>>> = {
  run: 'runs',
  walk: 'walks',
  cycle: 'rides',
  swim: 'swims',
};

/**
 * "3 lifts · 3 runs, 21 km · 2 yoga · 1 rest": the plan's sessions by kind, lift days together.
 * `runDistance` ("21 km") goes after the runs when given.
 */
export function planSummary(
  data: Pick<QuestData, 'activities'>,
  plan: WeekPlan,
  runDistance?: string,
): string {
  const days = weekdays().map((d) => plan[d]);
  const sessions = days.flat();
  const lifts = sessions.filter((s) => isLiftSession(s.activity)).length;
  const others = [...new Set(sessions.map((s) => s.activity))].filter((a) => !isLiftSession(a));
  const rests = days.filter((d) => d.length === 0).length;
  return [
    ...(lifts > 0 ? [`${lifts} ${lifts === 1 ? 'lift' : 'lifts'}`] : []),
    ...others.map((activity) => {
      const count = sessions.filter((s) => s.activity === activity).length;
      const name = activityInfo(data, activity).name.toLowerCase();
      const label = count === 1 ? name : (PLURALS[activity] ?? name);
      const distance = activity === 'run' && runDistance ? `, ${runDistance}` : '';
      return `${count} ${label}${distance}`;
    }),
    `${rests} rest`,
  ].join(' · ');
}

/** What's typed to make an activity of one's own. */
export type CustomActivityDraft = Omit<CustomActivity, 'id'>;

/** Adds an activity of the person's own, logged by time like yoga. */
export function addActivity(data: QuestData, draft: CustomActivityDraft, id: EntryId): QuestData {
  const activity: CustomActivity = { ...draft, name: draft.name.trim(), id };
  return { ...data, activities: [...data.activities, activity] };
}

/** The activity `value` names, built in or one of the person's own, or undefined if none. */
export function findActivity(
  data: Pick<QuestData, 'activities'>,
  value: string,
): ActivityId | undefined {
  return isBuiltInActivity(value) ? value : data.activities.find((a) => a.id === value)?.id;
}
