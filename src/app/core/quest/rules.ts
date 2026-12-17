/**
 * Points rules (the "How goals and points work" note on the FitQuest design canvas). Every function
 * here is pure: it takes the saved data and today's date and works everything out again, so nothing
 * about points is ever stored and the rules can change without migrating data.
 */
import type { GoalProgress, GoalSet } from '@core/models/points.models';
import type {
  ActivityId,
  CalorieDay,
  LiftSession,
  PlanSession,
  QuestData,
  Workout,
} from '@core/models/quest.models';
import type { IsoDate } from '@shared/models/iso-date.models';
import { addDays, dayRange, daysInMonth, startOfMonth, startOfWeek } from '@shared/util/dates';
import { formatDuration, formatNumber, formatPoints } from '@shared/util/format';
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
import { activityInfo, isCardioActivity, isLiftSession } from './activities';
import { activeExercises } from './exercises';
import { liftProgressDetail, liftProgressOn } from './lift-progress';
import { sessionsOn } from './plan';
import {
  daySessions,
  FLEXIBLE_DAYS_FROM,
  paidSessionCount,
  SESSION_POINTS,
  targetMinutes,
  type DoneSession,
  type SessionRow,
} from './sessions';
import { newBestsOn } from './strength';

export const POINTS = {
  lift: 60,
  /** At most once a lifting day, however many lifts beat their best. */
  newBest: 20,
  runPerKm: 10,
  logCalories: 10,
  withinCalories: 30,
  /** The one calorie mission from CALORIES_ONE_FROM: log and stay within the goal. */
  calories: 40,
  steps: 30,
  dailyBonus: 50,
  weekly: {
    lifts: 100,
    runs: 100,
    sessions: 150,
    runCount: 50,
    steps: 40,
    within: 80,
    logged: 40,
    weighIns: 20,
    bonus: 150,
  },
  monthly: {
    lifts: 300,
    runs: 300,
    sessions: 450,
    runCount: 150,
    within: 250,
    logged: 150,
    weightLoss: 200,
    bonus: 500,
  },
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
  weekly: {
    lifts: 3,
    runs: 3,
    runKm: 15,
    withinDays: 5,
    weighInDays: 5,
    weighInDaysBefore: 2,
    stepDays: 5,
  },
  monthly: { lifts: 12, runs: 12, runKm: 60, withinDays: 20, lossKg: 2 },
  /** A checkpoint every `checkpointKg` lost, on the way to the goal weight. */
  milestone: { lossKg: 5, withinStreak: 7, checkpointKg: 2 },
} as const;

/** Weeks before this Monday keep the old "weigh in twice" goal, so past points don't change. */
export const WEIGH_IN_DAYS_FROM = '2026-12-14';

/** Weeks from this Monday, and months from this 1st, count sessions from the plan (see sessions.ts). */
export const FLEXIBLE_WEEKS_FROM = '2026-12-14';
export const FLEXIBLE_MONTHS_FROM = '2026-12-01';

// ---------- Looking things up ----------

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
  fields: Omit<GoalProgress, 'isDone' | 'isPending' | 'isExtra' | 'isMissed'> & {
    isPending?: boolean;
    isExtra?: boolean;
    isMissed?: boolean;
  },
): GoalProgress {
  return {
    ...fields,
    isDone: fields.have >= fields.need,
    isPending: fields.isPending ?? false,
    isExtra: fields.isExtra ?? false,
    isMissed: fields.isMissed ?? false,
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
function cardioRate(activity: ActivityId, unit: DistanceUnit): string {
  const perKm = isCardioActivity(activity) ? SESSION_POINTS.perKm[activity] : 0;
  const perUnit = unit === 'km' ? perKm : Math.round(perKm / MILES_PER_KM);
  return `+${perUnit} per ${unit}`;
}

const UNPAID_NOTE = `no points: ${SESSION_POINTS.paidPerDay} sessions a day max`;

/** "12 sets logged" for a lift day, "31:40" for cardio, "32 min" for a timed session. */
function doneDetail(data: QuestData, done: DoneSession): string {
  const kind = activityInfo(data, done.activity).kind;
  if (kind === 'lift') {
    return done.sets > 0
      ? `${done.sets} ${done.sets === 1 ? 'set' : 'sets'} logged`
      : 'Lifting session';
  }
  return kind === 'cardio' ? formatDuration(done.seconds) : `${Math.round(done.seconds / 60)} min`;
}

/** "Walk · 8 km", "Yoga · 32 min", "Back & biceps". */
function doneTitle(data: QuestData, done: DoneSession): string {
  const info = activityInfo(data, done.activity);
  const unit = data.settings.units.distance;
  if (info.kind === 'cardio') {
    return `${info.name} · ${formatDistance(done.km, unit)}`;
  }
  return info.kind === 'timed' ? `${info.name} · ${Math.round(done.seconds / 60)} min` : info.name;
}

/**
 * "In progress · 5 of 12 sets ticked" while a lift day is being logged, "Log sets for 4 exercises"
 * before, or "Lifting session".
 */
function liftToDoDetail(data: QuestData, day: IsoDate, session: LiftSession): string {
  const progress = liftProgressOn(data, day, session);
  if (progress) {
    return liftProgressDetail(progress);
  }
  const exercises = activeExercises(data, session).length;
  return exercises > 0
    ? `Log sets for ${exercises} ${exercises === 1 ? 'exercise' : 'exercises'}`
    : 'Lifting session';
}

/** A planned session not done yet: what it asks for and what it would earn. */
function toDoGoal(
  data: QuestData,
  day: IsoDate,
  row: SessionRow,
  planned: PlanSession,
): GoalProgress {
  const info = activityInfo(data, planned.activity);
  const unit = data.settings.units.distance;
  const fields = {
    id: `session-${row.index}`,
    points: row.points,
    have: 0,
    need: 1,
    tone: 'training',
    icon: info.icon,
  } as const;
  if (isLiftSession(planned.activity)) {
    return goal({
      ...fields,
      title: info.name,
      detail: liftToDoDetail(data, day, planned.activity),
    });
  }
  if (info.kind === 'timed') {
    const minutes = targetMinutes(data, planned, planned.activity);
    return goal({
      ...fields,
      title: `${info.name} · ${minutes} min`,
      detail: `${formatPoints(SESSION_POINTS.timed)} at ${minutes} min`,
    });
  }
  const rate = cardioRate(planned.activity, unit);
  return goal({
    ...fields,
    title: info.name,
    detail: rate,
  });
}

/** A planned session once done: as planned ("Run · 5.2 km"), or swapped ("Yoga instead of run"). */
function doneGoal(
  data: QuestData,
  day: IsoDate,
  row: SessionRow,
  planned: PlanSession,
  done: DoneSession,
): GoalProgress {
  const info = activityInfo(data, planned.activity);
  const unit = data.settings.units.distance;
  const isSwap = day >= FLEXIBLE_DAYS_FROM && done.activity !== planned.activity;
  let title = doneTitle(data, done);
  let detail = doneDetail(data, done);
  if (isSwap) {
    title = `${activityInfo(data, done.activity).name} instead of ${info.name.toLowerCase()}`;
    detail = doneTitle(data, done).split(' · ')[1] ?? detail;
  } else if (planned.activity === 'run') {
    title = `Run · ${formatDistance(done.km, unit)}`;
  } else if (info.kind === 'lift') {
    title = info.name;
  }
  return goal({
    id: `session-${row.index}`,
    title,
    points: row.points,
    have: 1,
    need: 1,
    detail: row.isUnpaid ? `${detail} · ${UNPAID_NOTE}` : detail,
    tone: 'training',
    icon: activityInfo(data, done.activity).icon,
  });
}

/** A session done beyond the plan: it earns its points too, but the daily bonus doesn't need it. */
function extraGoal(data: QuestData, row: SessionRow, done: DoneSession): GoalProgress {
  return goal({
    id: `extra-${row.index}`,
    title: doneTitle(data, done),
    points: row.points,
    have: 1,
    need: 1,
    detail: row.isUnpaid ? `Extra session · ${UNPAID_NOTE}` : 'Extra session',
    tone: 'training',
    icon: activityInfo(data, done.activity).icon,
    isExtra: true,
  });
}

/** A day with nothing planned: marked rested, or any session done counts. */
function restGoal(data: QuestData, day: IsoDate, hasSession: boolean): GoalProgress {
  const rested = data.restDays.includes(day) || (hasSession && day >= FLEXIBLE_DAYS_FROM);
  return goal({
    id: 'rest',
    title: 'Rest day',
    points: 0,
    have: rested ? 1 : 0,
    need: 1,
    detail: rested ? 'Recovery counts too' : 'Tap once you’ve taken it easy',
    tone: 'training',
    icon: 'rest',
  });
}

/** The day's session missions: one per planned session (or rest), then any extras. */
export function sessionGoals(data: QuestData, day: IsoDate): readonly GoalProgress[] {
  const { planned, extras } = daySessions(data, day);
  const rows = planned.flatMap((row) => {
    if (row.planned === undefined) {
      return [];
    }
    return [
      row.done
        ? doneGoal(data, day, row, row.planned, row.done)
        : toDoGoal(data, day, row, row.planned),
    ];
  });
  const extraRows = extras.flatMap((row) => (row.done ? [extraGoal(data, row, row.done)] : []));
  return [...(rows.length > 0 ? rows : [restGoal(data, day, extras.length > 0)]), ...extraRows];
}

/** The daily steps mission, from the day the flexible rules start, while it's on. */
function stepsGoal(data: QuestData, day: IsoDate): readonly GoalProgress[] {
  const { on, target } = data.settings.steps;
  if (!on || day < FLEXIBLE_DAYS_FROM) {
    return [];
  }
  const steps = data.steps.find((s) => s.date === day)?.steps;
  let detail = 'Type in your step count';
  if (steps !== undefined) {
    detail =
      steps >= target
        ? `${formatNumber(steps)} steps`
        : `${formatNumber(steps)} so far · ${formatNumber(target - steps)} to go`;
  }
  return [
    goal({
      id: 'steps',
      title: `Walk ${formatNumber(target)} steps`,
      points: POINTS.steps,
      have: steps !== undefined && steps >= target ? 1 : 0,
      need: 1,
      detail,
      tone: 'training',
      icon: 'steps',
    }),
  ];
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

/** Days from this one have no "Set a new best" mission; days before keep it, so their points stay. */
export const NEW_BEST_UNTIL = '2026-12-17';

/** On a lifting day: +20 for beating any lift's best (see strength.ts), once however many do. */
function newBestGoal(data: QuestData, day: IsoDate): readonly GoalProgress[] {
  if (day >= NEW_BEST_UNTIL) {
    return [];
  }
  const bests = newBestsOn(data, day);
  const isLiftDay =
    sessionsOn(data.settings, day).some((s) => isLiftSession(s.activity)) ||
    (day >= FLEXIBLE_DAYS_FROM && data.workouts.some((w) => w.date === day && w.kind === 'lift'));
  if (!isLiftDay) {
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

/** Days from this one have one calorie mission, "Stay within", in place of "Log" and "Stay within". */
export const CALORIES_ONE_FROM = '2026-12-17';

/** "Stay within 1,750 kcal": ticked by logging, +40 at midnight if within, crossed out if over. */
function caloriesGoal(data: QuestData, day: IsoDate, today: IsoDate): GoalProgress {
  const goalKcal = data.settings.calorieGoal;
  const logged = caloriesOn(data, day);
  const isToday = day === today;
  let detail: string;
  if (logged === undefined) {
    detail = isToday ? 'Log your calories from your food app' : 'Not logged';
  } else if (logged.kcal > goalKcal) {
    detail = `Over by ${formatNumber(logged.kcal - goalKcal)} kcal`;
  } else if (isToday) {
    detail = `${formatNumber(goalKcal - logged.kcal)} kcal left · counts at midnight`;
  } else {
    detail = `${formatNumber(logged.kcal)} kcal`;
  }
  return goal({
    id: 'calories',
    title: `Stay within ${formatNumber(goalKcal)} kcal`,
    points: POINTS.calories,
    have: isWithinGoal(data, day, today) ? 1 : 0,
    need: 1,
    detail,
    isPending: isToday && logged !== undefined && logged.kcal <= goalKcal,
    isMissed: logged !== undefined && logged.kcal > goalKcal,
    tone: 'food',
    icon: 'calories',
  });
}

export function dailyGoals(data: QuestData, day: IsoDate, today: IsoDate): GoalSet {
  return goalSet(
    'daily',
    [
      ...sessionGoals(data, day),
      ...(day >= CALORIES_ONE_FROM
        ? [caloriesGoal(data, day, today)]
        : oldCalorieGoals(data, day, today)),
      ...stepsGoal(data, day),
      ...newBestGoal(data, day),
      weighInGoal(data, day),
    ],
    POINTS.dailyBonus,
  );
}

/** Days before CALORIES_ONE_FROM: "Log calories" +10 and "Stay within" +30, so their points stay. */
function oldCalorieGoals(data: QuestData, day: IsoDate, today: IsoDate): readonly GoalProgress[] {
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
  return [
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
  ];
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

/** Sessions a day can be paid for, planned in `days`: the target for "N sessions". */
function plannedSessionCount(data: QuestData, days: readonly IsoDate[]): number {
  return sum(
    days.map((d) => Math.min(sessionsOn(data.settings, d).length, SESSION_POINTS.paidPerDay)),
  );
}

/** Runs planned in `days`: the week's target for "Run N times". */
function plannedRunCount(data: QuestData, days: readonly IsoDate[]): number {
  return days.flatMap((d) => sessionsOn(data.settings, d).filter((s) => s.activity === 'run'))
    .length;
}

/** The month's run target: a week of the plan as it stood on the 1st, times 4 (3 a week → 12). */
function monthlyRunCount(data: QuestData, from: IsoDate): number {
  return plannedRunCount(data, dayRange(from, addDays(from, 6))) * 4;
}

/**
 * The training goals from the plan: "N sessions" (paid ones, at most 2 a day), any activity, and,
 * when the plan has runs, "Run N times" (any distance). Nothing planned still asks for one session.
 */
function planGoals(
  data: QuestData,
  days: readonly IsoDate[],
  workouts: readonly Workout[],
  points: { readonly sessions: number; readonly runCount: number },
  runsNeeded: number,
): readonly GoalProgress[] {
  const need = Math.max(1, plannedSessionCount(data, days));
  const have = sum(days.map((d) => paidSessionCount(data, d)));
  const ran = runsOf(workouts).length;
  return [
    goal({
      id: 'sessions',
      title: `${need} ${need === 1 ? 'session' : 'sessions'}`,
      points: points.sessions,
      have: Math.min(have, need),
      need,
      detail: `${have} of ${need} · any activity counts`,
      tone: 'training',
      icon: 'lift',
    }),
    ...(runsNeeded > 0
      ? [
          goal({
            id: 'run-count',
            title: runsNeeded === 1 ? 'Run once' : `Run ${runsNeeded} times`,
            points: points.runCount,
            have: Math.min(ran, runsNeeded),
            need: runsNeeded,
            detail: `${ran} of ${runsNeeded} runs · any distance`,
            tone: 'training',
            icon: 'run',
          }),
        ]
      : []),
  ];
}

/** "Hit 10,000 steps on 5 days", while the steps mission is on. */
function stepDaysGoal(data: QuestData, from: IsoDate, to: IsoDate): readonly GoalProgress[] {
  const { on, target } = data.settings.steps;
  if (!on) {
    return [];
  }
  const need = TARGETS.weekly.stepDays;
  const days = data.steps.filter((s) => s.date >= from && s.date <= to && s.steps >= target).length;
  return [
    goal({
      id: 'step-days',
      title: `Hit ${formatNumber(target)} steps on ${need} days`,
      points: POINTS.weekly.steps,
      have: days,
      need,
      detail: `${days} of ${need} days`,
      tone: 'training',
      icon: 'steps',
    }),
  ];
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
  const isFlexible = from >= FLEXIBLE_WEEKS_FROM;
  const training = isFlexible
    ? [
        ...planGoals(data, days, workouts, p, plannedRunCount(data, days)),
        ...stepDaysGoal(data, from, to),
      ]
    : [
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
      ];
  return goalSet(
    'weekly',
    [
      ...training,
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
  const training =
    from >= FLEXIBLE_MONTHS_FROM
      ? planGoals(data, days, workouts, p, monthlyRunCount(data, from))
      : [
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
        ];
  return goalSet(
    'monthly',
    [
      ...training,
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
