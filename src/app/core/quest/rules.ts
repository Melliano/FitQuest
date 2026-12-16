/**
 * Points rules (the "How goals and points work" note on the FitQuest design canvas). Every function
 * here is pure: it takes the saved data and today's date and works everything out again, so nothing
 * about points is ever stored and the rules can change without migrating data.
 */
import type { GoalProgress, GoalSet } from '@core/models/points.models';
import type { CalorieDay, LiftSession, QuestData, Workout } from '@core/models/quest.models';
import { isLiftSession } from './activities';
import type { IsoDate } from '@shared/models/iso-date.models';
import { addDays, dayRange, daysInMonth, startOfMonth, startOfWeek } from '@shared/util/dates';
import { formatDuration, formatNumber } from '@shared/util/format';
import { assertNever } from '@shared/util/assert-never';
import type { DistanceUnit } from '@shared/models/units.models';
import {
  MILES_PER_KM,
  formatBodyWeight,
  formatDistance,
  formatDistanceProgress,
  formatDistanceTarget,
  formatWeightProgress,
  formatWeightTarget,
} from '@shared/util/units';
import { activeExercises } from './exercises';
import { liftLabel } from './labels';
import { liftProgressDetail, liftProgressOn } from './lift-progress';
import { sessionsOn } from './plan';
import { plannedKmOn } from './run-plan';
import { newBestsOn } from './strength';

export const POINTS = {
  lift: 60,
  /** At most once a lifting day, however many lifts beat their best. */
  newBest: 20,
  runPerKm: 10,
  logCalories: 10,
  withinCalories: 30,
  dailyBonus: 50,
  weekly: { lifts: 100, runs: 100, within: 80, logged: 40, weighIns: 20, bonus: 150 },
  monthly: { lifts: 300, runs: 300, within: 250, logged: 150, weightLoss: 200, bonus: 500 },
  milestone: {
    first5k: 250,
    first10k: 500,
    lose5kg: 300,
    withinStreak: 200,
    goalWeight: 1000,
    checkpoint: 100,
  },
  perLevel: 500,
} as const;

export const TARGETS = {
  weekly: { lifts: 3, runs: 3, runKm: 15, withinDays: 5, weighInDays: 5, weighInDaysBefore: 2 },
  monthly: { lifts: 12, runs: 12, runKm: 60, withinDays: 20, lossKg: 2 },
  /** A checkpoint every `checkpointKg` lost, on the way to the goal weight. */
  milestone: { lossKg: 5, withinStreak: 7, checkpointKg: 2 },
} as const;

/** Weeks before this Monday keep the old "weigh in twice" goal, so past points don't change. */
export const WEIGH_IN_DAYS_FROM = '2026-12-14';

// ---------- Looking things up ----------

/**
 * The day's session as these rules read it: its first planned session, as a lift day, a run (any
 * other activity) or rest. Days can hold more than one session, but only one is scored for now.
 */
export function plannedSessionOn(data: QuestData, day: IsoDate): LiftSession | 'run' | 'rest' {
  const first = sessionsOn(data.settings, day)[0];
  if (first === undefined) {
    return 'rest';
  }
  return isLiftSession(first.activity) ? first.activity : 'run';
}

export function workoutsBetween(data: QuestData, from: IsoDate, to: IsoDate): readonly Workout[] {
  return data.workouts.filter((w) => w.date >= from && w.date <= to);
}

export function runsOf(workouts: readonly Workout[]): readonly { km: number; seconds: number }[] {
  return workouts.flatMap((w) =>
    w.kind === 'cardio' && w.activity === 'run'
      ? [{ km: w.distanceKm, seconds: w.durationSeconds }]
      : [],
  );
}

function liftCount(workouts: readonly Workout[]): number {
  return workouts.filter((w) => w.kind === 'lift').length;
}

export function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

/** One decimal place, to keep floating-point dust out of km and kg. */
export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function caloriesOn(data: QuestData, day: IsoDate): CalorieDay | undefined {
  return data.calories.find((c) => c.date === day);
}

/** A day counts as within the goal only once it's over. */
export function isWithinGoal(data: QuestData, day: IsoDate, today: IsoDate): boolean {
  const logged = caloriesOn(data, day);
  return day < today && logged !== undefined && logged.kcal <= data.settings.calorieGoal;
}

export function goal(
  fields: Omit<GoalProgress, 'isDone' | 'isPending' | 'isExtra'> & {
    isPending?: boolean;
    isExtra?: boolean;
  },
): GoalProgress {
  return {
    ...fields,
    isDone: fields.have >= fields.need,
    isPending: fields.isPending ?? false,
    isExtra: fields.isExtra ?? false,
  };
}

/** The goals the "all done" bonus needs: every goal but the extra ones. */
export function requiredGoals(set: GoalSet): readonly GoalProgress[] {
  return set.goals.filter((g) => !g.isExtra);
}

export function goalSet(
  period: GoalSet['period'],
  goals: readonly GoalProgress[],
  bonus: number,
): GoalSet {
  return { period, goals, bonus, isBonusEarned: goals.every((g) => g.isDone || g.isExtra) };
}

// ---------- Daily ----------

/** "+10 per km", or "+16 per mi" (points are worked out per km, so this is rounded). */
function runRate(unit: DistanceUnit): string {
  const perUnit = unit === 'km' ? POINTS.runPerKm : Math.round(POINTS.runPerKm / MILES_PER_KM);
  return `+${perUnit} per ${unit}`;
}

function sessionGoal(data: QuestData, day: IsoDate): GoalProgress {
  const planned = plannedSessionOn(data, day);
  const done = workoutsBetween(data, day, day);
  switch (planned) {
    case 'rest': {
      const rested = data.restDays.includes(day);
      return goal({
        id: 'session',
        title: 'Rest day',
        points: 0,
        have: rested ? 1 : 0,
        need: 1,
        detail: rested ? 'Recovery counts too' : 'Tap once you’ve taken it easy',
        tone: 'training',
        icon: 'rest',
      });
    }
    case 'run':
      return runDayGoal(data, day, done);
    case 'chest-triceps':
    case 'back-biceps':
    case 'shoulders-legs':
      return goal({
        id: 'session',
        title: liftLabel(planned),
        points: POINTS.lift,
        have: Math.min(1, liftCount(done)),
        need: 1,
        detail: liftDetail(data, day, done, planned),
        tone: 'training',
        icon: 'lift',
      });
    default:
      return assertNever(planned);
  }
}

/**
 * A run day: "Run day · 5.2 km" once run. Before, "Run 6 km" with the points it would earn when the
 * run plan has a distance for the day (only a run earns them), or "Run day" at so much per km.
 */
function runDayGoal(data: QuestData, day: IsoDate, done: readonly Workout[]): GoalProgress {
  const unit = data.settings.units.distance;
  const runs = runsOf(done);
  const km = round1(sum(runs.map((r) => r.km)));
  const plannedKm = plannedKmOn(data, day);
  const fields = { id: 'session', need: 1, tone: 'training', icon: 'run' } as const;
  if (km > 0) {
    const time = formatDuration(sum(runs.map((r) => r.seconds)));
    return goal({
      ...fields,
      title: `Run day · ${formatDistance(km, unit)}`,
      points: Math.round(km * POINTS.runPerKm),
      have: 1,
      detail:
        plannedKm === undefined
          ? time
          : `${time} · planned ${formatDistanceTarget(plannedKm, unit)}`,
    });
  }
  if (plannedKm === undefined) {
    return goal({ ...fields, title: 'Run day', points: 0, have: 0, detail: runRate(unit) });
  }
  return goal({
    ...fields,
    title: `Run ${formatDistanceTarget(plannedKm, unit)}`,
    points: Math.round(plannedKm * POINTS.runPerKm),
    have: 0,
    detail: `From your run plan · ${runRate(unit)}`,
  });
}

/**
 * "12 sets logged" once done, "In progress · 5 of 12 sets ticked" while it's being logged, "Log sets
 * for 4 exercises" before, or "Lifting session".
 */
function liftDetail(
  data: QuestData,
  day: IsoDate,
  done: readonly Workout[],
  session: LiftSession,
): string {
  const sets = sum(done.map((w) => (w.kind === 'lift' ? w.sets.length : 0)));
  if (liftCount(done) > 0) {
    return sets > 0 ? `${sets} ${sets === 1 ? 'set' : 'sets'} logged` : 'Lifting session';
  }
  const progress = liftProgressOn(data, day, session);
  if (progress) {
    return liftProgressDetail(progress);
  }
  const exercises = activeExercises(data, session).length;
  return exercises > 0
    ? `Log sets for ${exercises} ${exercises === 1 ? 'exercise' : 'exercises'}`
    : 'Lifting session';
}

/**
 * Weighing in earns nothing on its own and isn't needed for the daily bonus: it counts towards the
 * weekly "weigh in on 5 days" goal, which says how many so far.
 */
function weighInGoal(data: QuestData, day: IsoDate): GoalProgress {
  const monday = startOfWeek(day);
  const days = new Set(
    data.weighIns.filter((w) => w.date >= monday && w.date <= day).map((w) => w.date),
  ).size;
  const today = data.weighIns.filter((w) => w.date === day).at(-1);
  const need = TARGETS.weekly.weighInDays;
  return goal({
    id: 'weigh-in',
    title: 'Weigh in',
    points: 0,
    have: today ? 1 : 0,
    need: 1,
    detail: today
      ? `${formatBodyWeight(today.kg, data.settings.units.bodyWeight)} · ${days} of ${need} days this week`
      : `Counts towards ${need} days this week · ${days} so far`,
    tone: 'training',
    icon: 'scale',
    isExtra: true,
  });
}

/** On a lifting day: +20 for beating any lift's best (see strength.ts), once however many do. */
function newBestGoal(data: QuestData, day: IsoDate): readonly GoalProgress[] {
  const planned = plannedSessionOn(data, day);
  const bests = newBestsOn(data, day);
  if (planned === 'run' || planned === 'rest') {
    return [];
  }
  const names = data.exercises.filter((e) => bests.includes(e.id)).map((e) => e.name);
  return [
    goal({
      id: 'new-best',
      title: 'Set a new best',
      points: POINTS.newBest,
      have: bests.length > 0 ? 1 : 0,
      need: 1,
      detail: names.length > 0 ? names.join(', ') : 'Beat any lift’s best estimated 1RM',
      tone: 'training',
      icon: 'lift',
      isExtra: true,
    }),
  ];
}

export function dailyGoals(data: QuestData, day: IsoDate, today: IsoDate): GoalSet {
  const goalKcal = data.settings.calorieGoal;
  const logged = caloriesOn(data, day);
  const isToday = day === today;
  const within = isWithinGoal(data, day, today);
  let withinDetail: string;
  if (logged === undefined) {
    withinDetail = 'Log your calories first';
  } else if (logged.kcal > goalKcal) {
    withinDetail = `${formatNumber(logged.kcal - goalKcal)} kcal over`;
  } else if (isToday) {
    withinDetail = `${formatNumber(goalKcal - logged.kcal)} kcal left · counts at midnight`;
  } else {
    withinDetail = `${formatNumber(logged.kcal)} kcal`;
  }
  return goalSet(
    'daily',
    [
      sessionGoal(data, day),
      goal({
        id: 'log-calories',
        title: isToday ? "Log today's calories" : 'Log calories',
        points: POINTS.logCalories,
        have: logged === undefined ? 0 : 1,
        need: 1,
        detail:
          logged === undefined ? 'From your food app' : `${formatNumber(logged.kcal)} kcal logged`,
        tone: 'food',
        icon: 'calories',
      }),
      goal({
        id: 'within-calories',
        title: `Stay within ${formatNumber(goalKcal)} kcal`,
        points: POINTS.withinCalories,
        have: within ? 1 : 0,
        need: 1,
        detail: withinDetail,
        isPending: isToday && logged !== undefined && logged.kcal <= goalKcal,
        tone: 'food',
        icon: 'calories',
      }),
      ...newBestGoal(data, day),
      weighInGoal(data, day),
    ],
    POINTS.dailyBonus,
  );
}

// ---------- Weekly and monthly ----------

function countDays(days: readonly IsoDate[], test: (day: IsoDate) => boolean): number {
  return days.filter(test).length;
}

function runGoal(
  data: QuestData,
  workouts: readonly Workout[],
  runsNeeded: number,
  kmNeeded: number,
  points: number,
): GoalProgress {
  const runs = runsOf(workouts);
  const km = round1(sum(runs.map((r) => r.km)));
  // Both halves matter, so progress is the weaker of the two.
  const progress = Math.min(runs.length / runsNeeded, km / kmNeeded, 1);
  const unit = data.settings.units.distance;
  return goal({
    id: 'runs',
    title: `${runsNeeded} runs, ${formatDistanceTarget(kmNeeded, unit)} in total`,
    points,
    have: progress,
    need: 1,
    detail: `${runs.length} of ${runsNeeded} runs · ${formatDistanceProgress(km, kmNeeded, unit)}`,
    tone: 'training',
    icon: 'run',
  });
}

export function weeklyGoals(data: QuestData, day: IsoDate, today: IsoDate): GoalSet {
  const from = startOfWeek(day);
  const to = addDays(from, 6);
  const days = dayRange(from, to);
  const workouts = workoutsBetween(data, from, to);
  const lifts = liftCount(workouts);
  const within = countDays(days, (d) => isWithinGoal(data, d, today));
  const logged = countDays(days, (d) => caloriesOn(data, d) !== undefined);
  const weighIns = data.weighIns.filter((w) => w.date >= from && w.date <= to).length;
  const weighInDays =
    from < WEIGH_IN_DAYS_FROM ? TARGETS.weekly.weighInDaysBefore : TARGETS.weekly.weighInDays;
  const t = TARGETS.weekly;
  const p = POINTS.weekly;
  return goalSet(
    'weekly',
    [
      goal({
        id: 'lifts',
        title: `${t.lifts} lifting sessions`,
        points: p.lifts,
        have: lifts,
        need: t.lifts,
        detail: `${lifts} of ${t.lifts}`,
        tone: 'training',
        icon: 'lift',
      }),
      runGoal(data, workouts, t.runs, t.runKm, p.runs),
      goal({
        id: 'logged',
        title: 'Log calories all 7 days',
        points: p.logged,
        have: logged,
        need: 7,
        detail: `${logged} of 7 days`,
        tone: 'food',
        icon: 'calories',
      }),
      goal({
        id: 'within',
        title: `Within ${formatNumber(data.settings.calorieGoal)} kcal on ${t.withinDays} days`,
        points: p.within,
        have: within,
        need: t.withinDays,
        detail: `${within} of ${t.withinDays} days`,
        tone: 'food',
        icon: 'calories',
      }),
      goal({
        id: 'weigh-ins',
        title:
          weighInDays === TARGETS.weekly.weighInDaysBefore
            ? 'Weigh in twice'
            : `Weigh in on ${weighInDays} days`,
        points: p.weighIns,
        have: weighIns,
        need: weighInDays,
        detail: `${weighIns} of ${weighInDays} days`,
        tone: 'training',
        icon: 'scale',
      }),
    ],
    p.bonus,
  );
}

/** Weight lost since the month began: from the last weigh-in before it (or its first) to the latest. */
function lossInMonth(data: QuestData, from: IsoDate, to: IsoDate): number {
  const sorted = [...data.weighIns].sort((a, b) => a.date.localeCompare(b.date));
  const before = sorted.filter((w) => w.date < from).at(-1);
  const inMonth = sorted.filter((w) => w.date >= from && w.date <= to);
  const baseline = before ?? inMonth[0];
  const latest = inMonth.at(-1);
  return baseline && latest ? Math.max(0, round1(baseline.kg - latest.kg)) : 0;
}

export function monthlyGoals(data: QuestData, day: IsoDate, today: IsoDate): GoalSet {
  const from = startOfMonth(day);
  const length = daysInMonth(day);
  const to = addDays(from, length - 1);
  const days = dayRange(from, to);
  const workouts = workoutsBetween(data, from, to);
  const lifts = liftCount(workouts);
  const within = countDays(days, (d) => isWithinGoal(data, d, today));
  const logged = countDays(days, (d) => caloriesOn(data, d) !== undefined);
  const lost = lossInMonth(data, from, to);
  const t = TARGETS.monthly;
  const p = POINTS.monthly;
  return goalSet(
    'monthly',
    [
      goal({
        id: 'lifts',
        title: `Lift ${t.lifts} times`,
        points: p.lifts,
        have: lifts,
        need: t.lifts,
        detail: `${lifts} of ${t.lifts}`,
        tone: 'training',
        icon: 'lift',
      }),
      {
        ...runGoal(data, workouts, t.runs, t.runKm, p.runs),
        title: `Run ${t.runs} times, ${formatDistanceTarget(t.runKm, data.settings.units.distance)}`,
      },
      goal({
        id: 'logged',
        title: 'Log calories every day',
        points: p.logged,
        have: logged,
        need: length,
        detail: `${logged} of ${length} days`,
        tone: 'food',
        icon: 'calories',
      }),
      goal({
        id: 'within',
        title: `Within ${formatNumber(data.settings.calorieGoal)} kcal on ${t.withinDays} days`,
        points: p.within,
        have: within,
        need: t.withinDays,
        detail: `${within} of ${t.withinDays} days`,
        tone: 'food',
        icon: 'calories',
      }),
      goal({
        id: 'weight-loss',
        title: `Lose ${formatWeightTarget(t.lossKg, data.settings.units.bodyWeight)} this month`,
        points: p.weightLoss,
        have: lost,
        need: t.lossKg,
        detail: formatWeightProgress(lost, t.lossKg, data.settings.units.bodyWeight),
        tone: 'training',
        icon: 'scale',
      }),
    ],
    p.bonus,
  );
}

// ---------- Totals for one period ----------

export function earnedIn(set: GoalSet): number {
  const goals = sum(set.goals.filter((g) => g.isDone).map((g) => g.points));
  return goals + (set.isBonusEarned ? set.bonus : 0);
}
