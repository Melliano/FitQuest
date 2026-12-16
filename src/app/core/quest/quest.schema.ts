import { z } from 'zod';
import type {
  ActivityId,
  BuiltInActivity,
  PlanDay,
  QuestData,
  QuestSettings,
  WeekPlan,
} from '@core/models/quest.models';
import { parseClockTime } from '@shared/util/clock-time';
import { parseIsoDate, weekdayOf } from '@shared/util/dates';
import { DEFAULT_EXERCISES, DEFAULT_SETTINGS, toEntryId } from './defaults';
import type { IsoDate } from '@shared/models/iso-date.models';

/**
 * The shape FitQuest saves in local storage, checked when it's read back (§7.3). Bump `version`
 * and add a migration when the saved shape changes.
 *
 * - 1: first release.
 * - 2: adds `settings.pastPlans`, so changing the plan doesn't change past points.
 * - 3: adds the exercise list, sets on lifting sessions, and settings for units, theme, reminders
 *   and how the weight goal is aimed at.
 * - 4: adds `restDays`: a planned rest day only counts once it's marked as rested.
 * - 5: adds `settings.feedback`: sounds and vibration on or off.
 * - 6: each reminder has a time of day as well as on/off.
 * - 7: adds `liftsInProgress`: lift days being logged, kept set by set until they're completed.
 * - 8: adds `runWeeks`: the distances planned for each week's runs.
 * - 9: a plan day holds a list of sessions (none for rest) of any activity; adds timed sessions
 *   (yoga and the like), swims, the person's own `activities`, daily `steps` and their setting.
 */
export const STORAGE_VERSION = 9;

const isoDate = z.string().transform((value, ctx) => {
  const day = parseIsoDate(value);
  if (day === undefined) {
    ctx.addIssue({ code: 'custom', message: `Not a date: ${value}` });
    return z.NEVER;
  }
  return day;
});

const entryId = z.string().min(1).transform(toEntryId);

const clock = z.string().transform((value, ctx) => {
  const time = parseClockTime(value);
  if (time === undefined) {
    ctx.addIssue({ code: 'custom', message: `Not a time of day: ${value}` });
    return z.NEVER;
  }
  return time;
});
const effort = z.enum(['easy', 'steady', 'all-out']);
const liftSession = z.enum(['chest-triceps', 'back-biceps', 'shoulders-legs']);
const plannedSession = z.enum(['chest-triceps', 'back-biceps', 'shoulders-legs', 'run', 'rest']);
const builtInActivity = z.enum([
  'chest-triceps',
  'back-biceps',
  'shoulders-legs',
  'run',
  'walk',
  'cycle',
  'swim',
  'yoga',
  'pilates',
  'stretching',
]);
const timedActivity = z.enum(['yoga', 'pilates', 'stretching']);

function isBuiltIn(value: string): value is BuiltInActivity {
  return builtInActivity.safeParse(value).success;
}

/** A built-in activity by name, or the id of one the person made. */
const activityId = z
  .string()
  .min(1)
  .transform((value): ActivityId => (isBuiltIn(value) ? value : toEntryId(value)));
/** Yoga and the like, or the id of one the person made (all logged by time). */
const timedActivityId = z
  .string()
  .min(1)
  .transform((value) => {
    const timed = timedActivity.safeParse(value);
    return timed.success ? timed.data : toEntryId(value);
  });
const positive = z.number().nonnegative();

const liftSet = z.object({ exerciseId: entryId, kg: positive, reps: z.number().int().positive() });

// JSON has no undefined, so a set's empty kg or reps is left out when saved.
const liftInProgress = z.object({
  date: isoDate,
  session: liftSession,
  effort,
  exercises: z.array(
    z.object({
      exerciseId: entryId,
      sets: z.array(
        z.object({ kg: positive.optional(), reps: positive.optional(), isDone: z.boolean() }),
      ),
    }),
  ),
});

const exercise = z.object({
  id: entryId,
  name: z.string().min(1),
  sessions: z.array(liftSession),
  equipment: z.enum(['barbell', 'dumbbells', 'machine', 'cable', 'kettlebell', 'bodyweight']),
  trackBy: z.enum(['weight', 'reps']),
  targetSets: z.number().int().positive(),
  targetReps: z.number().int().positive(),
  stepKg: z.number().positive(),
  archived: z.boolean(),
});

const cardioV8 = z.object({
  id: entryId,
  kind: z.literal('cardio'),
  date: isoDate,
  activity: z.enum(['run', 'walk', 'cycle']),
  distanceKm: positive,
  durationSeconds: positive,
  effort,
});

const cardio = z.object({
  id: entryId,
  kind: z.literal('cardio'),
  date: isoDate,
  activity: z.enum(['run', 'walk', 'cycle', 'swim']),
  distanceKm: positive,
  durationSeconds: positive,
  effort,
});

const liftV2 = z.object({
  id: entryId,
  kind: z.literal('lift'),
  date: isoDate,
  session: liftSession,
  effort,
});

const timed = z.object({
  id: entryId,
  kind: z.literal('timed'),
  date: isoDate,
  activity: timedActivityId,
  minutes: positive,
  effort,
});

const lift = liftV2.extend({ sets: z.array(liftSet) });
const workoutV8 = z.discriminatedUnion('kind', [lift, cardioV8]);
const workout = z.discriminatedUnion('kind', [lift, cardio, timed]);
const workoutV2 = z.discriminatedUnion('kind', [liftV2, cardioV8]);

const weekPlanV8 = z.object({
  mon: plannedSession,
  tue: plannedSession,
  wed: plannedSession,
  thu: plannedSession,
  fri: plannedSession,
  sat: plannedSession,
  sun: plannedSession,
});

const planDay = z.array(z.object({ activity: activityId, amount: positive.optional() }));
const weekPlan = z.object({
  mon: planDay,
  tue: planDay,
  wed: planDay,
  thu: planDay,
  fri: planDay,
  sat: planDay,
  sun: planDay,
});

const settingsV1 = z.object({
  calorieGoal: positive,
  startWeightKg: positive,
  goalWeightKg: positive,
  plan: weekPlanV8,
});

const settingsV2 = settingsV1.extend({
  pastPlans: z.array(z.object({ until: isoDate, plan: weekPlanV8 })),
});

const settingsV4 = settingsV2.extend({
  weightGoalAim: z.discriminatedUnion('by', [
    z.object({ by: z.literal('date'), date: isoDate }),
    z.object({ by: z.literal('pace'), kgPerWeek: z.number().positive() }),
  ]),
  units: z.object({
    bodyWeight: z.enum(['kg', 'lb', 'st']),
    lifts: z.enum(['kg', 'lb']),
    distance: z.enum(['km', 'mi']),
  }),
  theme: z.enum(['light', 'dark', 'system']),
  reminders: z.object({ weighIn: z.boolean(), calories: z.boolean(), liftDay: z.boolean() }),
});

const settingsV5 = settingsV4.extend({
  feedback: z.object({ sounds: z.boolean(), vibration: z.boolean() }),
});

const reminder = z.object({ on: z.boolean(), time: clock });

const settingsV8 = settingsV5.extend({
  reminders: z.object({ weighIn: reminder, calories: reminder, liftDay: reminder }),
});

const settings = settingsV8.extend({
  plan: weekPlan,
  pastPlans: z.array(z.object({ until: isoDate, plan: weekPlan })),
  steps: z.object({ on: z.boolean(), target: positive }),
});

const questDataV3 = z.object({
  settings: settingsV4,
  exercises: z.array(exercise),
  workouts: z.array(workoutV8),
  calories: z.array(z.object({ date: isoDate, kcal: positive })),
  weighIns: z.array(z.object({ date: isoDate, kg: positive })),
  treats: z.array(z.object({ id: entryId, title: z.string().min(1), cost: positive })),
  redemptions: z.array(
    z.object({
      id: entryId,
      treatId: entryId,
      title: z.string(),
      cost: positive,
      date: isoDate,
    }),
  ),
});

const questDataV4 = questDataV3.extend({ restDays: z.array(isoDate) });
const questDataV5 = questDataV4.extend({ settings: settingsV5 });
const questDataV6 = questDataV4.extend({ settings: settingsV8 });
const questDataV7 = questDataV6.extend({ liftsInProgress: z.array(liftInProgress) });
const questDataV8 = questDataV7.extend({
  runWeeks: z.array(z.object({ weekOf: isoDate, km: z.array(positive) })),
});
const questData = questDataV8.extend({
  settings,
  workouts: z.array(workout),
  activities: z.array(z.object({ id: entryId, name: z.string().min(1), targetMinutes: positive })),
  steps: z.array(z.object({ date: isoDate, steps: positive })),
});

const questDataV2 = questDataV3
  .omit({ exercises: true })
  .extend({ settings: settingsV2, workouts: z.array(workoutV2) });
const questDataV1 = questDataV2.extend({ settings: settingsV1 });

type QuestDataV2 = z.infer<typeof questDataV2>;
/** Versions 3 to 5 saved reminders as plain on/off. */
interface OnOffReminders {
  readonly weighIn: boolean;
  readonly calories: boolean;
  readonly liftDay: boolean;
}
/** Version 5's data: reminders with no times. */
type QuestDataV5 = Omit<QuestDataV6, 'settings'> & {
  readonly settings: Omit<QuestDataV6['settings'], 'reminders'> & {
    readonly reminders: OnOffReminders;
  };
};
/** Version 4's data: also no sounds and vibration settings. */
type QuestDataV4 = Omit<QuestDataV5, 'settings'> & {
  readonly settings: Omit<QuestDataV5['settings'], 'feedback'>;
};

type WeekPlanV8 = z.infer<typeof weekPlanV8>;
type PlannedSessionV8 = WeekPlanV8['mon'];

/** Version 8's data: one session or rest a day, no activities of your own and no steps. */
type QuestDataV8 = Omit<QuestData, 'settings' | 'activities' | 'steps'> & {
  readonly settings: Omit<QuestSettings, 'plan' | 'pastPlans' | 'steps'> & {
    readonly plan: WeekPlanV8;
    readonly pastPlans: readonly {
      readonly until: QuestData['restDays'][number];
      readonly plan: WeekPlanV8;
    }[];
  };
};

/** Version 7's data: no planned run distances. */
type QuestDataV7 = Omit<QuestDataV8, 'runWeeks'>;

/** Version 6's data: also no lift days in progress. */
type QuestDataV6 = Omit<QuestDataV7, 'liftsInProgress'>;

function toPlanDay(session: PlannedSessionV8): PlanDay {
  return session === 'rest' ? [] : [{ activity: session }];
}

function toWeekPlan(plan: WeekPlanV8): WeekPlan {
  return {
    mon: toPlanDay(plan.mon),
    tue: toPlanDay(plan.tue),
    wed: toPlanDay(plan.wed),
    thu: toPlanDay(plan.thu),
    fri: toPlanDay(plan.fri),
    sat: toPlanDay(plan.sat),
    sun: toPlanDay(plan.sun),
  };
}

/**
 * Version 8 → 9: each day's one session becomes a list of one (rest, none), in past plans too. The
 * steps mission starts on, as for a new install; nothing has been made or counted yet.
 */
function fromV8(data: QuestDataV8): QuestData {
  const { settings } = data;
  return {
    ...data,
    settings: {
      ...settings,
      plan: toWeekPlan(settings.plan),
      pastPlans: settings.pastPlans.map((past) => ({ ...past, plan: toWeekPlan(past.plan) })),
      steps: DEFAULT_SETTINGS.steps,
    },
    activities: [],
    steps: [],
  };
}

/** Version 7 → 8: no distances planned yet. */
function fromV7(data: QuestDataV7): QuestDataV8 {
  return { ...data, runWeeks: [] };
}

/** Version 6 → 7: nothing was in progress. */
function fromV6(data: QuestDataV6): QuestDataV7 {
  return { ...data, liftsInProgress: [] };
}

/** Version 5 → 6: reminders keep on/off and get the default times. */
function fromV5(data: QuestDataV5): QuestDataV6 {
  const times = DEFAULT_SETTINGS.reminders;
  const { weighIn, calories, liftDay } = data.settings.reminders;
  return {
    ...data,
    settings: {
      ...data.settings,
      reminders: {
        weighIn: { on: weighIn, time: times.weighIn.time },
        calories: { on: calories, time: times.calories.time },
        liftDay: { on: liftDay, time: times.liftDay.time },
      },
    },
  };
}

/** Version 4 → 5: sounds and vibration start on, as for a new install. */
function fromV4(data: QuestDataV4): QuestDataV5 {
  return { ...data, settings: { ...data.settings, feedback: DEFAULT_SETTINGS.feedback } };
}

/**
 * Version 3 → 4: before, every planned rest day counted by itself. A rest day with calories logged
 * could have earned the daily bonus, so those are marked as rested and their points don't move.
 */
function fromV3(data: Omit<QuestDataV4, 'restDays'>): QuestDataV4 {
  const { plan, pastPlans } = data.settings;
  const planOnDay = (day: IsoDate): WeekPlanV8 =>
    pastPlans.find((past) => day < past.until)?.plan ?? plan;
  const restDays = [...new Set(data.calories.map((c) => c.date))]
    .filter((day) => planOnDay(day)[weekdayOf(day)] === 'rest')
    .sort();
  return { ...data, restDays };
}

/** Version 2 → 3: the starter exercise list, no sets on old sessions, default settings. */
function fromV2(data: QuestDataV2): Omit<QuestDataV4, 'restDays'> {
  const { weightGoalAim, units, theme } = DEFAULT_SETTINGS;
  const reminders: OnOffReminders = { weighIn: false, calories: false, liftDay: false };
  return {
    ...data,
    settings: { ...data.settings, weightGoalAim, units, theme, reminders },
    exercises: DEFAULT_EXERCISES,
    workouts: data.workouts.map((w) => (w.kind === 'lift' ? { ...w, sets: [] } : w)),
  };
}

const storedQuest = z.union([
  z.object({ version: z.literal(STORAGE_VERSION), data: questData }),
  z.object({ version: z.literal(8), data: questDataV8 }).transform(({ data }) => ({
    version: STORAGE_VERSION,
    data: fromV8(data),
  })),
  z.object({ version: z.literal(7), data: questDataV7 }).transform(({ data }) => ({
    version: STORAGE_VERSION,
    data: fromV8(fromV7(data)),
  })),
  z.object({ version: z.literal(6), data: questDataV6 }).transform(({ data }) => ({
    version: STORAGE_VERSION,
    data: fromV8(fromV7(fromV6(data))),
  })),
  z.object({ version: z.literal(5), data: questDataV5 }).transform(({ data }) => ({
    version: STORAGE_VERSION,
    data: fromV8(fromV7(fromV6(fromV5(data)))),
  })),
  z.object({ version: z.literal(4), data: questDataV4 }).transform(({ data }) => ({
    version: STORAGE_VERSION,
    data: fromV8(fromV7(fromV6(fromV5(fromV4(data))))),
  })),
  z.object({ version: z.literal(3), data: questDataV3 }).transform(({ data }) => ({
    version: STORAGE_VERSION,
    data: fromV8(fromV7(fromV6(fromV5(fromV4(fromV3(data)))))),
  })),
  z.object({ version: z.literal(2), data: questDataV2 }).transform(({ data }) => ({
    version: STORAGE_VERSION,
    data: fromV8(fromV7(fromV6(fromV5(fromV4(fromV3(fromV2(data))))))),
  })),
  // Version 1 had no plan history: everything so far used the current plan.
  z.object({ version: z.literal(1), data: questDataV1 }).transform(({ data }) => ({
    version: STORAGE_VERSION,
    data: fromV8(
      fromV7(
        fromV6(
          fromV5(
            fromV4(fromV3(fromV2({ ...data, settings: { ...data.settings, pastPlans: [] } }))),
          ),
        ),
      ),
    ),
  })),
]);

/** The saved data, or undefined when there's none or it can't be read. */
export function parseStoredQuest(value: unknown): QuestData | undefined {
  const result = storedQuest.safeParse(value);
  return result.success ? result.data.data : undefined;
}

export function toStoredQuest(data: QuestData): { version: number; data: QuestData } {
  return { version: STORAGE_VERSION, data };
}
