import type { GoalProgress, GoalSet, PointsSummary } from '@core/models/points.models';
import { isUntickable } from '@core/quest/untick';
import type { LiftSession, PlanDay, QuestData, WeekPlan } from '@core/models/quest.models';
import { dayLabel, dayTag, planSummary } from '@core/quest/activities';
import { loggableDays } from '@core/quest/backfill';
import { goalIconSvg } from '@core/quest/icons';
import { liftProgressOn } from '@core/quest/lift-progress';
import { sessionsOn } from '@core/quest/plan';
import { plannedKmOn, runDaysIn } from '@core/quest/run-plan';
import { weightSummary } from '@core/quest/weight-summary';
import {
  dailyGoals,
  monthlyGoals,
  plannedSessionOn,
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
import type { CatchUpVm, MissionLink, MissionVm, PeriodCardVm, TodayVm } from './today.models';

/** The day's one scored session, as the rules read it for now. */
type PlannedSession = LiftSession | 'run' | 'rest';

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function toMissionVm(goal: GoalProgress): GoalRowVm {
  return {
    id: goal.id,
    title: goal.title,
    detail: goal.detail,
    points: formatPoints(goal.points),
    isDone: goal.isDone,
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

/**
 * Where a mission leads, pushed onto Today so Back returns here, and already set up for it: the
 * day's session (its run, or its lift session with that session's exercises), calories or the
 * weigh-in on Log, and Calories for staying within the goal (done or not).
 */
function missionLink(
  goal: GoalProgress,
  planned: PlannedSession,
  day: DayParam,
): MissionLink | undefined {
  if (isRestDay(goal)) {
    return undefined;
  }
  if (goal.id === 'within-calories') {
    return { path: '/today/calories', queryParams: 'day' in day ? day : undefined };
  }
  if (goal.isDone) {
    return undefined;
  }
  switch (goal.id) {
    case 'session':
    case 'new-best':
      return planned === 'rest' ? undefined : logFor(planned, day);
    case 'log-calories':
      return logFor('calories', day);
    case 'weigh-in':
      return logFor('weigh-in', day);
    default:
      return undefined;
  }
}

/** Today's planned rest day: tapped to mark it rested (or tapped again to undo). */
function isRestDay(goal: GoalProgress): boolean {
  return goal.id === 'session' && goal.icon === 'rest';
}

function toTodayMission(
  goal: GoalProgress,
  planned: PlannedSession,
  day: DayParam,
  isLiftInProgress: boolean,
): MissionVm {
  return {
    ...toMissionVm(goal),
    isInProgress: goal.id === 'session' && !goal.isDone && isLiftInProgress,
    link: missionLink(goal, planned, day),
    isRestToggle: isRestDay(goal),
    isUntickable: goal.isDone && isUntickable(goal.id),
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

/** "5.2 km" once run, else the planned "6 km"; undefined on other days or with no distance. */
function runDistance(data: QuestData, day: IsoDate, isDone: boolean): string | undefined {
  const runKm = round1(sum(runsOf(workoutsBetween(data, day, day)).map((r) => r.km)));
  const km = isDone ? runKm : plannedKmOn(data, day);
  return km === undefined ? undefined : formatDistanceTarget(km, data.settings.units.distance);
}

function weekPlan(data: QuestData, today: IsoDate): readonly WeekPlanDayVm[] {
  const monday = startOfWeek(today);
  return DAY_NAMES.map((name, index) => {
    const date = addDays(monday, index);
    const plan = sessionsOn(data.settings, date);
    const session = plannedSessionOn(data, date);
    const isDone = session !== 'rest' && dailyGoals(data, date, today).goals[0]?.isDone === true;
    const distance = session === 'run' ? runDistance(data, date, isDone) : undefined;
    let state: WeekPlanDayVm['state'];
    if (isDone) {
      state = 'done';
    } else if (date === today) {
      state = 'today';
    } else if (session === 'rest') {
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

/** "3 lifts · 3 runs, 21 km · 1 rest", with this week's planned run distance. */
function weekSummary(data: QuestData, today: IsoDate): string {
  const km = sum(runDaysIn(data, startOfWeek(today)).map((day) => plannedKmOn(data, day) ?? 0));
  const distance = km > 0 ? formatDistanceTarget(km, data.settings.units.distance) : undefined;
  return planSummary(data, data.settings.plan, distance);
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
  const session = goals.find((g) => g.id === 'session');
  const calories = goals.find((g) => g.id === 'log-calories');
  const plan = sessionsOn(data.settings, day);
  return [
    ...(session?.isDone === false
      ? [plan.length === 0 ? 'your rest day' : dayLabel(data, plan).toLowerCase()]
      : []),
    ...(calories?.isDone === false ? ['calories'] : []),
  ];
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
      dots: required.map((g) => g.isDone),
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
  const planned = plannedSessionOn(data, day);
  const dayParam: DayParam = isToday ? {} : { day };
  const isLiftInProgress =
    planned !== 'run' && planned !== 'rest' && liftProgressOn(data, day, planned) !== undefined;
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
    missions: shown.goals.map((goal) => toTodayMission(goal, planned, dayParam, isLiftInProgress)),
    bonus: {
      label: isToday
        ? `Clear all ${required} today`
        : `Clear all ${required} on ${weekdayName(day)}`,
      points: `${formatPoints(shown.bonus)} bonus`,
      isEarned: shown.isBonusEarned,
    },
    week: weekPlan(data, today),
    weekSummary: weekSummary(data, today),
    hasRuns: weekdays().some((d) => data.settings.plan[d].some((s) => s.activity === 'run')),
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
