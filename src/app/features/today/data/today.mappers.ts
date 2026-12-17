import type { GoalProgress, GoalSet, PointsSummary } from '@core/models/points.models';
import { isUntickable } from '@core/quest/untick';
import type { PlanDay, QuestData, WeekPlan } from '@core/models/quest.models';
import { activityInfo, dayLabel, dayTag, isLiftSession, planSummary } from '@core/quest/activities';
import { loggableDays } from '@core/quest/backfill';
import { goalIconSvg } from '@core/quest/icons';
import { liftProgressOn } from '@core/quest/lift-progress';
import { FLEXIBLE_DAYS_FROM, SESSION_POINTS } from '@core/quest/sessions';
import { sessionsOn } from '@core/quest/plan';
import { weightSummary } from '@core/quest/weight-summary';
import {
  caloriesOn,
  dailyGoals,
  monthlyGoals,
  requiredGoals,
  round1,
  runsOf,
  sum,
  weeklyGoals,
  workoutsBetween,
} from '@core/quest/rules';
import { firstDay } from '@core/quest/totals';
import type { IsoDate } from '@shared/models/iso-date.models';
import type { GoalRowVm } from '@shared/ui/goal-row.models';
import {
  addDays,
  daysBetween,
  daysInMonth,
  formatLongDate,
  formatMonth,
  formatShortDate,
  startOfMonth,
  startOfWeek,
  weekdayOf,
  weekdays,
} from '@shared/util/dates';
import { formatNumber, formatPoints, toPercent } from '@shared/util/format';
import { formatDistanceTarget } from '@shared/util/units';
import type { MissionDayVm } from '../ui/mission-days.models';
import type { PlanSwap, WeekPlanDayVm } from '../ui/week-plan.models';
import type {
  CatchUpVm,
  MissionLink,
  MissionVm,
  PeriodCardVm,
  SessionActionsVm,
  TodayVm,
} from './today.models';

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function toMissionVm(goal: GoalProgress): GoalRowVm {
  return {
    id: goal.id,
    title: goal.title,
    detail: goal.detail,
    points: formatPoints(goal.points),
    isDone: goal.isDone,
    isMissed: goal.isMissed,
    tone: goal.tone,
    icon: goalIconSvg(goal.icon, false),
  };
}

/** Log, opened with one activity picked so the mission can be filled in straight away. */
function logFor(activity: string, day: DayParam): MissionLink {
  return { path: '/today/log', queryParams: { activity, ...day } };
}

/** `{ day: '2026-12-15' }` when catching up an earlier day, so Log and Calories open on it. */
type DayParam = Readonly<Record<string, string>>;

/** The planned session a mission is for: `session-1` is the day's second. */
function plannedFor(goal: GoalProgress, plan: PlanDay): PlanDay[number] | undefined {
  if (goal.id === 'new-best') {
    return plan.find((s) => isLiftSession(s.activity));
  }
  return goal.id.startsWith('session-')
    ? plan[Number(goal.id.slice('session-'.length))]
    : undefined;
}

/**
 * Where a mission leads, pushed onto Today so Back returns here, and already set up for it: the
 * planned session (a run, a lift day with its exercises, yoga…), calories, steps or the weigh-in
 * on Log, and Calories for staying within the goal (done or not).
 */
function missionLink(goal: GoalProgress, plan: PlanDay, day: DayParam): MissionLink | undefined {
  if (isRestDay(goal)) {
    return undefined;
  }
  // Once logged, the one calorie mission opens Calories to see or fix the day; before, Log.
  if (goal.id === 'within-calories' || (goal.id === 'calories' && isLogged(goal))) {
    return { path: '/today/calories', queryParams: 'day' in day ? day : undefined };
  }
  if (goal.isDone) {
    return undefined;
  }
  const planned = plannedFor(goal, plan);
  if (planned) {
    return logFor(planned.activity, day);
  }
  switch (goal.id) {
    case 'log-calories':
    case 'calories':
      return logFor('calories', day);
    case 'weigh-in':
      return logFor('weigh-in', day);
    case 'steps':
      return logFor('steps', day);
    default:
      return undefined;
  }
}

/** The calorie mission has calories logged: done, waiting for midnight, or over. */
function isLogged(goal: GoalProgress): boolean {
  return goal.isDone || goal.isPending || goal.isMissed;
}

/** The day's rest mission: tapped to mark it rested (or tapped again to undo). */
function isRestDay(goal: GoalProgress): boolean {
  return goal.id === 'rest';
}

function toTodayMission(
  data: QuestData,
  goal: GoalProgress,
  plan: PlanDay,
  day: IsoDate,
  dayParam: DayParam,
): MissionVm {
  const planned = goal.id.startsWith('session-') ? plannedFor(goal, plan) : undefined;
  const isLiftInProgress =
    planned !== undefined &&
    isLiftSession(planned.activity) &&
    liftProgressOn(data, day, planned.activity) !== undefined;
  return {
    ...toMissionVm(goal),
    isInProgress: !goal.isDone && isLiftInProgress,
    link: missionLink(goal, plan, dayParam),
    isRestToggle: isRestDay(goal),
    isUntickable: goal.isDone && isUntickable(goal.id),
    canSwap: planned !== undefined && !goal.isDone && day >= FLEXIBLE_DAYS_FROM,
  };
}

function doneCount(set: GoalSet): number {
  return requiredGoals(set).filter((g) => g.isDone).length;
}

/** How far through a set: finished goals count whole, unfinished ones by their progress. */
function setPercent(set: GoalSet): number {
  const goals = requiredGoals(set);
  const parts = goals.map((g) => (g.isDone ? 1 : Math.min(1, g.have / g.need)));
  return toPercent(
    parts.reduce((a, b) => a + b, 0),
    goals.length,
  );
}

function periodCards(data: QuestData, today: IsoDate): readonly PeriodCardVm[] {
  const day = dailyGoals(data, today, today);
  const week = weeklyGoals(data, today, today);
  const month = monthlyGoals(data, today, today);
  const monthEnd = addDays(startOfMonth(today), daysInMonth(today) - 1);
  const left = daysBetween(today, monthEnd);
  const restDay = weekdays().find((d) => data.settings.plan[d].length === 0);
  return [
    {
      id: 'daily',
      label: 'Today',
      count: `${doneCount(day)} of ${requiredGoals(day).length}`,
      note: 'goals done',
      percent: setPercent(day),
    },
    {
      id: 'weekly',
      label: 'This week',
      count: `${doneCount(week)} of ${requiredGoals(week).length}`,
      note: restDay ? `${capitalise(restDay)} is rest` : 'goals done',
      percent: setPercent(week),
    },
    {
      id: 'monthly',
      label: formatMonth(today),
      count: `${doneCount(month)} of ${requiredGoals(month).length}`,
      note: `${left} ${left === 1 ? 'day' : 'days'} left`,
      percent: setPercent(month),
    },
  ];
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function describe(data: QuestData, plan: PlanDay): string {
  return dayLabel(data, plan).toLowerCase();
}

/** "5.2 km" once run; undefined before, as a run has no set distance. */
function runDistance(data: QuestData, day: IsoDate): string | undefined {
  const km = round1(sum(runsOf(workoutsBetween(data, day, day)).map((r) => r.km)));
  return km > 0 ? formatDistanceTarget(km, data.settings.units.distance) : undefined;
}

function weekPlan(data: QuestData, today: IsoDate): readonly WeekPlanDayVm[] {
  const monday = startOfWeek(today);
  return DAY_NAMES.map((name, index) => {
    const date = addDays(monday, index);
    const plan = sessionsOn(data.settings, date);
    const sessions = dailyGoals(data, date, today).goals.filter((g) => g.id.startsWith('session-'));
    const isDone = sessions.length > 0 && sessions.every((g) => g.isDone);
    const hasRun = plan.some((s) => s.activity === 'run');
    const distance = hasRun ? runDistance(data, date) : undefined;
    let state: WeekPlanDayVm['state'];
    if (isDone) {
      state = 'done';
    } else if (date === today) {
      state = 'today';
    } else if (plan.length === 0) {
      state = 'rest';
    } else {
      state = date < today ? 'missed' : 'upcoming';
    }
    return {
      date,
      weekday: weekdayOf(date),
      letter: name.charAt(0),
      tag: dayTag(data, plan),
      distance,
      session: dayLabel(data, plan),
      state,
      description: `${name}, ${describe(data, plan)}${distance === undefined ? '' : `, ${distance}`}${state === 'done' ? ', done' : ''}${state === 'today' ? ', today' : ''}`,
      canMove: date > today || (date === today && state !== 'done'),
    };
  });
}

/** "3 lifts · 3 runs · 2 yoga · 1 rest". */
function weekSummary(data: QuestData): string {
  return planSummary(data, data.settings.plan);
}

function nextTreat(data: QuestData, balance: number): TodayVm['nextTreat'] {
  const next = [...data.treats].sort((a, b) => a.cost - b.cost).find((t) => t.cost > balance);
  return next
    ? {
        title: next.title,
        cost: formatNumber(next.cost),
        toGo: `${formatNumber(next.cost - balance)} to go`,
      }
    : undefined;
}

/** "Tuesday", from "Tuesday 15 December". */
function weekdayName(day: IsoDate): string {
  return formatLongDate(day).split(' ')[0] ?? '';
}

/** What's still to log on a day gone by: its session (or rest) and its calories. */
function openOn(data: QuestData, day: IsoDate, today: IsoDate): readonly string[] {
  const first = firstDay(data);
  if (day >= today || first === undefined || day < first) {
    return [];
  }
  const goals = dailyGoals(data, day, today).goals;
  const isCaloriesOpen = caloriesOn(data, day) === undefined;
  const plan = sessionsOn(data.settings, day);
  const open = goals.flatMap((g) => {
    if (g.isDone) {
      return [];
    }
    if (g.id === 'rest') {
      return ['your rest day'];
    }
    const planned = g.id.startsWith('session-') ? plannedFor(g, plan) : undefined;
    return planned ? [activityInfo(data, planned.activity).name.toLowerCase()] : [];
  });
  return [...open, ...(isCaloriesOpen ? ['calories'] : [])];
}

/** Today and the week before it: the days whose missions can still be ticked. */
export function missionDays(data: QuestData, today: IsoDate): readonly MissionDayVm[] {
  return loggableDays(today).map((day) => {
    const required = requiredGoals(dailyGoals(data, day, today));
    const done = required.filter((g) => g.isDone).length;
    const isToday = day === today;
    const plan = sessionsOn(data.settings, day);
    return {
      date: day,
      letter: weekdayName(day).charAt(0),
      number: String(Number(day.slice(8))),
      percent: toPercent(done, required.length),
      missedPercent: toPercent(required.filter((g) => g.isMissed).length, required.length),
      isComplete: done === required.length,
      isOpen: openOn(data, day, today).length > 0,
      isToday,
      description: `${isToday ? 'Today, ' : ''}${formatLongDate(day)}, ${dayLabel(data, plan).toLowerCase()}, ${done} of ${required.length} done`,
    };
  });
}

/** "run and calories", "chest & triceps". */
function joinAnd(items: readonly string[]): string {
  return items.length > 1
    ? `${items.slice(0, -1).join(', ')} and ${items.at(-1) ?? ''}`
    : items.join('');
}

/** The nudge to catch up: the latest day with something open, and how many more there are. */
export function catchUp(data: QuestData, today: IsoDate): CatchUpVm | undefined {
  const open = loggableDays(today)
    .map((day) => ({ day, missing: openOn(data, day, today) }))
    .filter((d) => d.missing.length > 0)
    .reverse();
  const [latest, ...rest] = open;
  if (latest === undefined) {
    return undefined;
  }
  const when = latest.day === addDays(today, -1) ? 'yesterday' : weekdayName(latest.day);
  const what = capitalise(joinAnd(latest.missing));
  const verb = latest.missing.length > 1 ? 'are' : 'is';
  const more =
    rest.length === 0
      ? ''
      : ` ${rest.length} more ${rest.length === 1 ? 'day has' : 'days have'} some too.`;
  return {
    day: latest.day,
    title: `Forgot to tick ${when}?`,
    detail: `${what} ${verb} still open.${more}`,
  };
}

/**
 * Adding a session, or doing something else instead of a planned one, on days the rules score
 * that way. Swapping needs a planned session that's still open.
 */
function sessionActions(
  data: QuestData,
  goals: readonly GoalProgress[],
  plan: PlanDay,
  day: IsoDate,
): SessionActionsVm | undefined {
  if (day < FLEXIBLE_DAYS_FROM) {
    return undefined;
  }
  const open = goals.flatMap((g) => {
    const planned = g.id.startsWith('session-') && !g.isDone ? plannedFor(g, plan) : undefined;
    return planned ? [activityInfo(data, planned.activity).name.toLowerCase()] : [];
  });
  return {
    addNote: `${formatShortDate(day)} · ${SESSION_POINTS.paidPerDay} sessions a day earn points`,
    swapNote: open.length > 0 ? `Instead of your ${joinOr(open)}` : undefined,
  };
}

/** "run or yoga". */
function joinOr(items: readonly string[]): string {
  return items.length > 1
    ? `${items.slice(0, -1).join(', ')} or ${items.at(-1) ?? ''}`
    : items.join('');
}

/** "Tue 15 Dec · yesterday", "Sun 13 Dec · 3 days ago". */
function shownDate(day: IsoDate, today: IsoDate): string {
  const ago = daysBetween(day, today);
  if (ago <= 0) {
    return formatShortDate(day);
  }
  return `${formatShortDate(day)} · ${ago === 1 ? 'yesterday' : `${ago} days ago`}`;
}

/**
 * Today's screen for `day`: today, or an earlier day being caught up. An earlier day shows its own
 * missions, and they link to Log and Calories with that day picked.
 */
export function toTodayVm(
  data: QuestData,
  summary: PointsSummary,
  today: IsoDate,
  day: IsoDate = today,
): TodayVm {
  const isToday = day === today;
  const shown = dailyGoals(data, day, today);
  const plan = sessionsOn(data.settings, day);
  const dayParam: DayParam = isToday ? {} : { day };
  const toNext = summary.pointsPerLevel - summary.pointsIntoLevel;
  const required = requiredGoals(shown).length;
  return {
    day,
    isToday,
    title: isToday ? "Today's missions" : `${weekdayName(day)}'s missions`,
    date: shownDate(day, today),
    days: missionDays(data, today),
    catchUp: isToday ? catchUp(data, today) : undefined,
    points: formatNumber(summary.balance),
    balance: summary.balance,
    streak: summary.streak > 0 ? `${summary.streak}-day streak` : undefined,
    periods: periodCards(data, today),
    missions: shown.goals.map((goal) => toTodayMission(data, goal, plan, day, dayParam)),
    sessionActions: sessionActions(data, shown.goals, plan, day),
    bonus: {
      label: isToday
        ? `Clear all ${required} today`
        : `Clear all ${required} on ${weekdayName(day)}`,
      points: `${formatPoints(shown.bonus)} bonus`,
      isEarned: shown.isBonusEarned,
    },
    week: weekPlan(data, today),
    weekSummary: weekSummary(data),
    level: {
      label: `Level ${summary.level}`,
      toNext: `${formatNumber(toNext)} pts to level ${summary.level + 1}`,
      percent: toPercent(summary.pointsIntoLevel, summary.pointsPerLevel),
    },
    weight: weightSummary(data, today),
    nextTreat: nextTreat(data, summary.balance),
  };
}

const SHORT_DAYS = {
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
  sun: 'Sun',
};

/** "Fri is now Run, Sat is Shoulders & legs", for the toast after a swap. */
export function toSwapMessage(data: QuestData, before: WeekPlan, swap: PlanSwap): string {
  const from = SHORT_DAYS[swap.from];
  const to = SHORT_DAYS[swap.to];
  return `${from} is now ${dayLabel(data, before[swap.to])}, ${to} is ${dayLabel(data, before[swap.from])}`;
}
