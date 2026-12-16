import type { ActivityId, PlanSession, QuestData, Workout } from '@core/models/quest.models';
import type { IsoDate } from '@shared/models/iso-date.models';
import { activityInfo, isCardioActivity, type ActivityKind } from './activities';
import { sessionsOn } from './plan';
import { plannedKmOn } from './run-plan';

/**
 * How a day's sessions are matched to its plan and scored (the "Flexible days" note on the design
 * canvas). Pure, like the rest of the rules: worked out again from what's logged every time.
 */

/** Days from this one on use these rules; earlier days keep the old ones, so their points stay. */
export const FLEXIBLE_DAYS_FROM = '2026-12-17';

const LIFT_POINTS = 60;
const TIMED_POINTS = 60;
const RUN_PER_KM = 10;
const WALK_PER_KM = 6;
const CYCLE_PER_KM = 3;
const SWIM_PER_KM = 40;
const PAID_PER_DAY = 2;
const SECONDS_PER_MINUTE = 60;

export const SESSION_POINTS = {
  lift: LIFT_POINTS,
  timed: TIMED_POINTS,
  /** Points per km of each kind of cardio. */
  perKm: { run: RUN_PER_KM, walk: WALK_PER_KM, cycle: CYCLE_PER_KM, swim: SWIM_PER_KM },
  /** Points are paid for this many sessions a day at most: the best ones. */
  paidPerDay: PAID_PER_DAY,
} as const;

/** One decimal place, to keep floating-point dust out of km. */
function tenths(value: number): number {
  const TENTHS = 10;
  return Math.round(value * TENTHS) / TENTHS;
}

/** One session done on a day: every workout of one activity, so two runs make one longer run. */
export interface DoneSession {
  readonly activity: ActivityId;
  readonly workouts: readonly Workout[];
  /** Cardio: the km, added up. */
  readonly km: number;
  /** Cardio and timed: the time taken, added up. */
  readonly seconds: number;
  /** Lift days: the sets logged. */
  readonly sets: number;
}

/** A row on the day: a planned session (done, swapped or not yet), or an extra one. */
export interface SessionRow {
  /** The planned session, or undefined for an extra one. */
  readonly planned: PlanSession | undefined;
  /** Its index in the day's plan, for a planned row. */
  readonly index: number;
  /** What was done for it: the same activity, something else instead, or nothing yet. */
  readonly done: DoneSession | undefined;
  /** What it earns: once done (0 past the daily limit), or what doing it as planned would. */
  readonly points: number;
  /** Done, but past the day's limit of paid sessions. */
  readonly isUnpaid: boolean;
}

export interface DaySessions {
  /** One per planned session, in plan order. Empty on a rest day. */
  readonly planned: readonly SessionRow[];
  /** Sessions done that day beyond the plan. */
  readonly extras: readonly SessionRow[];
}

function activityOf(workout: Workout): ActivityId {
  return workout.kind === 'lift' ? workout.session : workout.activity;
}

function secondsOf(workout: Workout): number {
  if (workout.kind === 'cardio') {
    return workout.durationSeconds;
  }
  return workout.kind === 'timed' ? workout.minutes * SECONDS_PER_MINUTE : 0;
}

/** The day's workouts, grouped into one done session per activity, in the order first logged. */
export function doneSessions(data: QuestData, day: IsoDate): readonly DoneSession[] {
  const workouts = data.workouts.filter((w) => w.date === day);
  const activities = [...new Set(workouts.map(activityOf))];
  return activities.map((activity) => {
    const mine = workouts.filter((w) => activityOf(w) === activity);
    return {
      activity,
      workouts: mine,
      km: tenths(mine.reduce((km, w) => km + (w.kind === 'cardio' ? w.distanceKm : 0), 0)),
      seconds: mine.reduce((total, w) => total + secondsOf(w), 0),
      sets: mine.reduce((total, w) => total + (w.kind === 'lift' ? w.sets.length : 0), 0),
    };
  });
}

/** The km a planned cardio session asks for: the run plan's for runs, else the plan's amount. */
export function plannedKm(data: QuestData, day: IsoDate, planned: PlanSession): number | undefined {
  if (planned.activity === 'run') {
    return plannedKmOn(data, day) ?? planned.amount;
  }
  return planned.amount;
}

/** The minutes a timed session needs to earn its points: the plan's, or the activity's own. */
export function targetMinutes(
  data: QuestData,
  planned: PlanSession | undefined,
  activity: ActivityId,
): number {
  return planned?.activity === activity && planned.amount !== undefined
    ? planned.amount
    : activityInfo(data, activity).targetMinutes;
}

function perKm(activity: ActivityId): number {
  return isCardioActivity(activity) ? SESSION_POINTS.perKm[activity] : 0;
}

/** What a done session earns before the daily limit, by its kind. */
function donePoints(data: QuestData, done: DoneSession, planned: PlanSession | undefined): number {
  const byKind: Readonly<Record<ActivityKind, () => number>> = {
    lift: () => SESSION_POINTS.lift,
    cardio: () => Math.round(done.km * perKm(done.activity)),
    timed: () =>
      done.seconds >= targetMinutes(data, planned, done.activity) * SECONDS_PER_MINUTE
        ? SESSION_POINTS.timed
        : 0,
  };
  return byKind[activityInfo(data, done.activity).kind]();
}

/** What a planned session would earn if done as planned, by its kind. */
function plannedPoints(data: QuestData, day: IsoDate, planned: PlanSession): number {
  const byKind: Readonly<Record<ActivityKind, () => number>> = {
    lift: () => SESSION_POINTS.lift,
    cardio: () => Math.round((plannedKm(data, day, planned) ?? 0) * perKm(planned.activity)),
    timed: () => SESSION_POINTS.timed,
  };
  return byKind[activityInfo(data, planned.activity).kind]();
}

/**
 * Before the flexible rules, only the planned kind of session counted: a run on a run day, any
 * lift on a lift day. Nothing else was matched or paid.
 */
function matchesOldRules(data: QuestData, planned: PlanSession, done: DoneSession): boolean {
  const plannedKind = activityInfo(data, planned.activity).kind;
  return plannedKind === 'lift'
    ? activityInfo(data, done.activity).kind === 'lift'
    : done.activity === planned.activity;
}

/**
 * The day's sessions against its plan. Each planned session first takes a done session of the same
 * activity; done sessions left over then stand in for planned ones still open, in plan order ("Yoga
 * instead of run"); any still left are extras. Only the best `paidPerDay` earn points.
 */
export function daySessions(data: QuestData, day: IsoDate): DaySessions {
  const plan = sessionsOn(data.settings, day);
  const done = doneSessions(data, day);
  const isFlexible = day >= FLEXIBLE_DAYS_FROM;
  const used = new Set<DoneSession>();
  const take = (test: (d: DoneSession) => boolean): DoneSession | undefined => {
    const found = done.find((d) => !used.has(d) && test(d));
    if (found) {
      used.add(found);
    }
    return found;
  };
  const exact = plan.map((planned) =>
    take((d) => (isFlexible ? d.activity === planned.activity : matchesOldRules(data, planned, d))),
  );
  const matched = isFlexible ? exact.map((d) => d ?? take(() => true)) : exact;
  const extras = isFlexible ? done.filter((d) => !used.has(d)) : [];

  const earned = [
    ...matched.flatMap((d, i) => (d ? [{ d, points: donePoints(data, d, plan[i]) }] : [])),
    ...extras.map((d) => ({ d, points: donePoints(data, d, undefined) })),
  ];
  const paid = new Set(
    [...earned]
      .sort((a, b) => b.points - a.points)
      .slice(0, isFlexible ? SESSION_POINTS.paidPerDay : earned.length)
      .map((e) => e.d),
  );
  const pointsOf = (d: DoneSession): number =>
    paid.has(d) ? (earned.find((e) => e.d === d)?.points ?? 0) : 0;

  return {
    planned: plan.map((planned, index) => {
      const d = matched[index];
      return {
        planned,
        index,
        done: d,
        points: d ? pointsOf(d) : plannedPoints(data, day, planned),
        isUnpaid: d !== undefined && !paid.has(d),
      };
    }),
    extras: extras.map((d, index) => ({
      planned: undefined,
      index,
      done: d,
      points: pointsOf(d),
      isUnpaid: !paid.has(d),
    })),
  };
}

/** Sessions that earned points on `day`: at most `paidPerDay`. */
export function paidSessionCount(data: QuestData, day: IsoDate): number {
  const { planned, extras } = daySessions(data, day);
  return [...planned, ...extras].filter((r) => r.done !== undefined && !r.isUnpaid).length;
}
