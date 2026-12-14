import type { GoalProgress, GoalSet, PointsSummary } from '@core/models/points.models';
import { isUntickable } from '@core/quest/untick';
import type { PlannedSession, QuestData, WeekPlan } from '@core/models/quest.models';
import { goalIconSvg } from '@core/quest/icons';
import { liftProgressOn } from '@core/quest/lift-progress';
import { planLabel, planTag } from '@core/quest/labels';
import { planOn } from '@core/quest/plan';
import { weightSummary } from '@core/quest/weight-summary';
import { dailyGoals, monthlyGoals, requiredGoals, weeklyGoals } from '@core/quest/rules';
import type { IsoDate } from '@shared/models/iso-date.models';
import type { GoalRowVm } from '@shared/ui/goal-row.models';
import {
  addDays,
  daysBetween,
  daysInMonth,
  formatMonth,
  formatShortDate,
  startOfMonth,
  startOfWeek,
  weekdayOf,
} from '@shared/util/dates';
import { formatNumber, formatPoints, toPercent } from '@shared/util/format';
import type { PlanSwap, WeekPlanDayVm } from '../ui/week-plan.models';
import type { MissionLink, MissionVm, PeriodCardVm, TodayVm } from './today.models';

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
function logFor(activity: string): MissionLink {
  return { path: '/today/log', queryParams: { activity } };
}

/**
 * Where a mission leads, pushed onto Today so Back returns here, and already set up for it: the
 * day's session (its run, or its lift session with that session's exercises), calories or the
 * weigh-in on Log, and Calories for staying within the goal (done or not).
 */
function missionLink(goal: GoalProgress, planned: PlannedSession): MissionLink | undefined {
  if (isRestDay(goal)) {
    return undefined;
  }
  if (goal.id === 'within-calories') {
    return { path: '/today/calories', queryParams: undefined };
  }
  if (goal.isDone) {
    return undefined;
  }
  switch (goal.id) {
    case 'session':
    case 'new-best':
      return planned === 'rest' ? undefined : logFor(planned);
    case 'log-calories':
      return logFor('calories');
    case 'weigh-in':
      return logFor('weigh-in');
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
  isLiftInProgress: boolean,
): MissionVm {
  return {
    ...toMissionVm(goal),
    isInProgress: goal.id === 'session' && !goal.isDone && isLiftInProgress,
    link: missionLink(goal, planned),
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
  const restDay = Object.entries(data.settings.plan).find(([, s]) => s === 'rest');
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
      note: restDay ? `${capitalise(restDay[0])} is rest` : 'goals done',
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

function describe(session: PlannedSession): string {
  return planTag(session).replace('\n', ' ').toLowerCase();
}

function weekPlan(data: QuestData, today: IsoDate): readonly WeekPlanDayVm[] {
  const monday = startOfWeek(today);
  return DAY_NAMES.map((name, index) => {
    const date = addDays(monday, index);
    const session = planOn(data.settings, date)[weekdayOf(date)];
    const isDone = session !== 'rest' && dailyGoals(data, date, today).goals[0]?.isDone === true;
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
      tag: planTag(session),
      session: planLabel(session),
      state,
      description: `${name}, ${describe(session)}${state === 'done' ? ', done' : ''}${state === 'today' ? ', today' : ''}`,
      canMove: date > today || (date === today && state !== 'done'),
    };
  });
}

function weekSummary(data: QuestData): string {
  const sessions = Object.values(data.settings.plan);
  const runs = sessions.filter((s) => s === 'run').length;
  const rests = sessions.filter((s) => s === 'rest').length;
  const lifts = sessions.length - runs - rests;
  return `${lifts} lifts · ${runs} runs · ${rests} rest`;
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

export function toTodayVm(data: QuestData, summary: PointsSummary, today: IsoDate): TodayVm {
  const day = dailyGoals(data, today, today);
  const planned = planOn(data.settings, today)[weekdayOf(today)];
  const isLiftInProgress =
    planned !== 'run' && planned !== 'rest' && liftProgressOn(data, today, planned) !== undefined;
  const toNext = summary.pointsPerLevel - summary.pointsIntoLevel;
  return {
    date: formatShortDate(today),
    points: formatNumber(summary.balance),
    balance: summary.balance,
    streak: summary.streak > 0 ? `${summary.streak}-day streak` : undefined,
    periods: periodCards(data, today),
    missions: day.goals.map((goal) => toTodayMission(goal, planned, isLiftInProgress)),
    bonus: {
      label: `Clear all ${requiredGoals(day).length} today`,
      points: `${formatPoints(day.bonus)} bonus`,
      isEarned: day.isBonusEarned,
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
export function toSwapMessage(before: WeekPlan, swap: PlanSwap): string {
  const from = SHORT_DAYS[swap.from];
  const to = SHORT_DAYS[swap.to];
  return `${from} is now ${planLabel(before[swap.to])}, ${to} is ${planLabel(before[swap.from])}`;
}
