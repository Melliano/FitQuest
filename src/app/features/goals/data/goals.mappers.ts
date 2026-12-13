import type { GoalPeriod, GoalProgress, GoalSet } from '@core/models/points.models';
import type { QuestData } from '@core/models/quest.models';
import { goalIconSvg } from '@core/quest/icons';
import { dailyGoals, monthlyGoals, requiredGoals, weeklyGoals } from '@core/quest/rules';
import { activeExercises } from '@core/quest/exercises';
import { newBestsOn } from '@core/quest/strength';
import { milestones } from '@core/quest/totals';
import { weightSummary } from '@core/quest/weight-summary';
import type { IsoDate } from '@shared/models/iso-date.models';
import type { GoalRowVm } from '@shared/ui/goal-row.models';
import { assertNever } from '@shared/util/assert-never';
import {
  addDays,
  daysBetween,
  daysInMonth,
  formatDayMonth,
  formatMonth,
  formatShortDate,
  startOfMonth,
  startOfWeek,
} from '@shared/util/dates';
import { formatNumber, formatPoints, toPercent } from '@shared/util/format';
import type { GoalsVm } from './goals.models';

const PERIODS: readonly GoalPeriod[] = ['daily', 'weekly', 'monthly', 'milestone'];

/** The period named in a link (`?period=monthly`), or Weekly when there's none or it's unknown. */
export function parseGoalPeriod(value: string | undefined): GoalPeriod {
  return PERIODS.find((period) => period === value) ?? 'weekly';
}

export function toGoalRowVm(goal: GoalProgress): GoalRowVm {
  return {
    id: goal.id,
    title: goal.title,
    detail: goal.detail,
    points: formatPoints(goal.points),
    isDone: goal.isDone,
    tone: goal.tone,
    icon: goalIconSvg(goal.icon, goal.isDone),
    percent: goal.isDone ? 100 : toPercent(goal.have, goal.need),
  };
}

function heading(
  period: GoalPeriod,
  set: GoalSet,
  today: IsoDate,
): Pick<GoalsVm, 'heading' | 'when' | 'bonus'> {
  const bonus = `All ${requiredGoals(set).length}: ${formatPoints(set.bonus)} bonus`;
  switch (period) {
    case 'daily':
      return { heading: 'Today', when: 'Resets at midnight', bonus };
    case 'weekly': {
      const monday = startOfWeek(today);
      return {
        heading: 'This week',
        when: `${formatShortDate(monday)} – ${formatShortDate(addDays(monday, 6))}`,
        bonus,
      };
    }
    case 'monthly': {
      const end = addDays(startOfMonth(today), daysInMonth(today) - 1);
      const left = daysBetween(today, end);
      return {
        heading: formatMonth(today),
        when: `${left} ${left === 1 ? 'day' : 'days'} left · ends ${formatDayMonth(end)}`,
        bonus,
      };
    }
    case 'milestone': {
      const worth = set.goals.reduce((total, g) => total + g.points, 0);
      return {
        heading: 'Milestones',
        when: 'One-off, never reset',
        bonus: `Worth up to ${formatPoints(worth)}`,
      };
    }
    default:
      return assertNever(period);
  }
}

function goalsFor(period: GoalPeriod, data: QuestData, today: IsoDate): GoalSet {
  switch (period) {
    case 'daily':
      return dailyGoals(data, today, today);
    case 'weekly':
      return weeklyGoals(data, today, today);
    case 'monthly':
      return monthlyGoals(data, today, today);
    case 'milestone':
      return milestones(data, today);
    default:
      return assertNever(period);
  }
}

/** How far back a new best still shows on the My lifts card. */
const RECENT_BEST_DAYS = 14;

function weightCard(data: QuestData, today: IsoDate): GoalsVm['weight'] {
  const summary = weightSummary(data, today);
  if (summary === undefined) {
    return { value: 'Weigh in', sub: 'Trend, goal and projection' };
  }
  const parts = [summary.pace, summary.projection].filter((p) => p !== undefined);
  return {
    value: summary.trend,
    sub: parts.length > 0 ? parts.join(' · ') : 'Weigh in to see your pace',
  };
}

function liftsCard(data: QuestData, today: IsoDate): GoalsVm['lifts'] {
  const count = activeExercises(data).length;
  const since = addDays(today, -RECENT_BEST_DAYS);
  const days = [...new Set(data.workouts.filter((w) => w.kind === 'lift').map((w) => w.date))]
    .filter((d) => d > since && d <= today)
    .sort()
    .reverse();
  const ids = days.map((d) => newBestsOn(data, d)).find((bests) => bests.length > 0) ?? [];
  const names = data.exercises.filter((e) => ids.includes(e.id)).map((e) => e.name);
  return {
    value: `${count} ${count === 1 ? 'exercise' : 'exercises'}`,
    sub:
      names.length > 0 ? `New best · ${names.join(', ')}` : 'Bests, history and what to lift next',
  };
}

export function toGoalsVm(data: QuestData, period: GoalPeriod, today: IsoDate): GoalsVm {
  const set = goalsFor(period, data, today);
  const required = requiredGoals(set);
  const done = required.filter((g) => g.isDone).length;
  return {
    date: formatShortDate(today),
    weight: weightCard(data, today),
    lifts: liftsCard(data, today),
    ...heading(period, set, today),
    done: `${formatNumber(done)} of ${required.length} done`,
    goals: set.goals.map(toGoalRowVm),
  };
}
