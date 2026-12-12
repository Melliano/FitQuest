import type { GoalProgress, GoalSet, PointsLine, PointsPreview } from '@core/models/points.models';
import type { QuestData } from '@core/models/quest.models';
import type { IsoDate } from '@shared/models/iso-date.models';
import { dailyGoals, monthlyGoals, weeklyGoals } from './rules';
import { milestones } from './totals';

const BONUS_LABEL: Readonly<Record<GoalSet['period'], string>> = {
  daily: 'All daily goals bonus',
  weekly: 'All weekly goals bonus',
  monthly: 'All monthly goals bonus',
  milestone: '',
};

function earnedPoints(goal: GoalProgress): number {
  return goal.isDone ? goal.points : 0;
}

function linesFor(before: GoalSet, after: GoalSet): readonly PointsLine[] {
  const lines = after.goals.flatMap((goal, index): PointsLine[] => {
    const was = before.goals[index];
    const gained = earnedPoints(goal) - (was ? earnedPoints(was) : 0);
    return gained > 0
      ? [
          {
            id: `${after.period}-${goal.id}`,
            label: goal.title,
            points: gained,
            isMilestone: after.period === 'milestone',
          },
        ]
      : [];
  });
  const bonus =
    after.isBonusEarned && !before.isBonusEarned && after.bonus > 0
      ? [
          {
            id: `${after.period}-bonus`,
            label: BONUS_LABEL[after.period],
            points: after.bonus,
            isMilestone: false,
          },
        ]
      : [];
  return [...lines, ...bonus];
}

/** What saving `after` in place of `before` would earn today, goal by goal. */
export function previewPoints(before: QuestData, after: QuestData, today: IsoDate): PointsPreview {
  const lines = [
    ...linesFor(dailyGoals(before, today, today), dailyGoals(after, today, today)),
    ...linesFor(weeklyGoals(before, today, today), weeklyGoals(after, today, today)),
    ...linesFor(monthlyGoals(before, today, today), monthlyGoals(after, today, today)),
    ...linesFor(milestones(before, today), milestones(after, today)),
  ];
  return { lines, total: lines.reduce((total, line) => total + line.points, 0) };
}
