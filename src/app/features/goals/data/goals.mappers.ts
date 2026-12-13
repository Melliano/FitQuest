import type { GoalPeriod, GoalProgress, GoalSet } from '@core/models/points.models';
import type { QuestData } from '@core/models/quest.models';
import { goalIconSvg } from '@core/quest/icons';
import { dailyGoals, monthlyGoals, requiredGoals, weeklyGoals } from '@core/quest/rules';
import { milestones } from '@core/quest/totals';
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
import { formatNumber, formatOneDecimal, formatPoints, toPercent } from '@shared/util/format';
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

export function toGoalsVm(data: QuestData, period: GoalPeriod, today: IsoDate): GoalsVm {
  const set = goalsFor(period, data, today);
  const latest = [...data.weighIns].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  const change = latest ? latest.kg - data.settings.startWeightKg : undefined;
  const required = requiredGoals(set);
  const done = required.filter((g) => g.isDone).length;
  return {
    date: formatShortDate(today),
    weightLabel: `Weight · goal ${formatOneDecimal(data.settings.goalWeightKg)} kg`,
    weight: latest ? `${formatOneDecimal(latest.kg)} kg` : 'No weigh-in yet',
    change:
      change === undefined || Math.abs(change) < 0.05
        ? undefined
        : `${change < 0 ? '−' : '+'}${formatOneDecimal(Math.abs(change))}`,
    ...heading(period, set, today),
    done: `${formatNumber(done)} of ${required.length} done`,
    goals: set.goals.map(toGoalRowVm),
  };
}
