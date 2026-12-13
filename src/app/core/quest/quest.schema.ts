import { z } from 'zod';
import type { QuestData } from '@core/models/quest.models';
import { parseIsoDate } from '@shared/util/dates';
import { toEntryId } from './defaults';

/**
 * The shape FitQuest saves in local storage, checked when it's read back (§7.3). Bump `version`
 * and add a migration when the saved shape changes.
 *
 * - 1: first release.
 * - 2: adds `settings.pastPlans`, so changing the plan doesn't change past points.
 */
export const STORAGE_VERSION = 2;

const isoDate = z.string().transform((value, ctx) => {
  const day = parseIsoDate(value);
  if (day === undefined) {
    ctx.addIssue({ code: 'custom', message: `Not a date: ${value}` });
    return z.NEVER;
  }
  return day;
});

const entryId = z.string().min(1).transform(toEntryId);
const effort = z.enum(['easy', 'steady', 'all-out']);
const liftSession = z.enum(['chest-triceps', 'back-biceps', 'shoulders-legs']);
const plannedSession = z.enum(['chest-triceps', 'back-biceps', 'shoulders-legs', 'run', 'rest']);
const positive = z.number().nonnegative();

const workout = z.discriminatedUnion('kind', [
  z.object({
    id: entryId,
    kind: z.literal('lift'),
    date: isoDate,
    session: liftSession,
    effort,
  }),
  z.object({
    id: entryId,
    kind: z.literal('cardio'),
    date: isoDate,
    activity: z.enum(['run', 'walk', 'cycle']),
    distanceKm: positive,
    durationSeconds: positive,
    effort,
  }),
]);

const weekPlan = z.object({
  mon: plannedSession,
  tue: plannedSession,
  wed: plannedSession,
  thu: plannedSession,
  fri: plannedSession,
  sat: plannedSession,
  sun: plannedSession,
});

const settingsV1 = z.object({
  calorieGoal: positive,
  startWeightKg: positive,
  goalWeightKg: positive,
  plan: weekPlan,
});

const settings = settingsV1.extend({
  pastPlans: z.array(z.object({ until: isoDate, plan: weekPlan })),
});

const questData = z.object({
  settings,
  workouts: z.array(workout),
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

const questDataV1 = questData.extend({ settings: settingsV1 });

const storedQuest = z.union([
  z.object({ version: z.literal(STORAGE_VERSION), data: questData }),
  // Version 1 had no plan history: everything so far used the current plan.
  z.object({ version: z.literal(1), data: questDataV1 }).transform(({ data }) => ({
    version: STORAGE_VERSION,
    data: { ...data, settings: { ...data.settings, pastPlans: [] } },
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
