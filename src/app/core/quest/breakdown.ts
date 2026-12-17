import type {
  DayPoints,
  GoalSet,
  PointsBreakdown,
  PointsFromSource,
} from '@core/models/points.models';
import type { QuestData } from '@core/models/quest.models';
import type { IsoDate } from '@shared/models/iso-date.models';
import { dayRange, startOfMonth, startOfWeek } from '@shared/util/dates';
import { dailyGoals, earnedIn, monthlyGoals, sum, weeklyGoals } from './rules';
import { firstDay, milestones } from './totals';

/**
 * How the points balance adds up, for the points screen: the same goals totalEarned() counts,
 * split by kind and by day, so every figure on the screen sums to the balance.
 */

function dayPoints(data: QuestData, date: IsoDate, today: IsoDate): DayPoints {
  const goals = dailyGoals(data, date, today);
  const total = earnedIn(goals);
  const bonus = goals.isBonusEarned ? goals.bonus : 0;
  return { date, missions: total - bonus, bonus, total, goals };
}

/** The goals met in some sets, and what they and their bonuses paid. */
function fromSets(source: PointsFromSource['source'], sets: readonly GoalSet[]): PointsFromSource {
  return {
    source,
    points: sum(sets.map(earnedIn)),
    count: sum(sets.map((s) => s.goals.filter((g) => g.isDone).length)),
  };
}

export function pointsBreakdown(data: QuestData, today: IsoDate): PointsBreakdown {
  const first = firstDay(data);
  const range = first === undefined || first > today ? [] : dayRange(first, today);
  const days = range.map((d) => dayPoints(data, d, today));
  const weeks = [...new Set(range.map(startOfWeek))].map((w) => weeklyGoals(data, w, today));
  const months = [...new Set(range.map(startOfMonth))].map((m) => monthlyGoals(data, m, today));
  const reached = milestones(data, today);
  const sources: readonly PointsFromSource[] = [
    { source: 'missions', points: sum(days.map((d) => d.missions)), count: days.length },
    {
      source: 'bonuses',
      points: sum(days.map((d) => d.bonus)),
      count: days.filter((d) => d.bonus > 0).length,
    },
    fromSets('weekly', weeks),
    fromSets('monthly', months),
    fromSets('milestones', [reached]),
  ];
  const earned = sum(sources.map((s) => s.points));
  const spent = sum(data.redemptions.map((r) => r.cost));
  return {
    earned,
    spent,
    balance: earned - spent,
    sources,
    days: [...days].reverse(),
    milestones: reached.goals.filter((g) => g.isDone),
    redemptions: [...data.redemptions].sort((a, b) => b.date.localeCompare(a.date)),
  };
}

/** One day's points, for the day screen. */
export function pointsOnDay(data: QuestData, date: IsoDate, today: IsoDate): DayPoints {
  return dayPoints(data, date, today);
}
