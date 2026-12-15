import type { GoalProgress, GoalSet, PointsSummary } from '@core/models/points.models';
import type { QuestData } from '@core/models/quest.models';
import type { IsoDate } from '@shared/models/iso-date.models';
import { addDays, dayRange, daysBetween, startOfMonth, startOfWeek } from '@shared/util/dates';
import { formatNumber } from '@shared/util/format';
import {
  formatBodyWeight,
  formatDistance,
  formatWeightChange,
  formatWeightProgress,
  formatWeightTarget,
} from '@shared/util/units';
import {
  dailyGoals,
  earnedIn,
  goal,
  goalSet,
  isWithinGoal,
  monthlyGoals,
  POINTS,
  round1,
  runsOf,
  sum,
  TARGETS,
  weeklyGoals,
} from './rules';

/** One-off milestones and the running totals: points, level and streak (see rules.ts). */

// ---------- Milestones ----------

function longestWithinStreak(data: QuestData, today: IsoDate): { best: number; current: number } {
  const days = [...data.calories]
    .filter((c) => isWithinGoal(data, c.date, today))
    .map((c) => c.date)
    .sort();
  let best = 0;
  let run = 0;
  let previous: IsoDate | undefined;
  for (const day of days) {
    run = previous !== undefined && daysBetween(previous, day) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    previous = day;
  }
  const current = previous !== undefined && daysBetween(previous, today) === 1 ? run : 0;
  return { best, current };
}

/** One milestone per `checkpointKg` lost, short of the goal weight (which has its own). */
function checkpoints(data: QuestData, lost: number): readonly GoalProgress[] {
  const { startWeightKg, goalWeightKg } = data.settings;
  const unit = data.settings.units.bodyWeight;
  const step = TARGETS.milestone.checkpointKg;
  const count = Math.ceil((startWeightKg - goalWeightKg) / step) - 1;
  return Array.from({ length: Math.max(0, count) }, (_, i) => {
    const kg = step * (i + 1);
    return goal({
      id: `checkpoint-${kg}`,
      title: `Under ${formatBodyWeight(startWeightKg - kg, unit)}`,
      points: POINTS.milestone.checkpoint,
      have: Math.min(lost, kg),
      need: kg,
      detail: `${formatWeightProgress(Math.min(lost, kg), kg, unit)} lost`,
      tone: 'training',
      icon: 'scale',
    });
  });
}

export function milestones(data: QuestData, today: IsoDate): GoalSet {
  const runs = runsOf(data.workouts);
  const longest = Math.max(0, ...runs.map((r) => r.km));
  const latest = [...data.weighIns].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  const lightest = Math.min(Infinity, ...data.weighIns.map((w) => w.kg));
  const { startWeightKg, goalWeightKg } = data.settings;
  const lost = latest ? Math.max(0, round1(startWeightKg - latest.kg)) : 0;
  // Checkpoints stay reached once reached, like the goal weight.
  const lightestLost = data.weighIns.length > 0 ? Math.max(0, round1(startWeightKg - lightest)) : 0;
  const streak = longestWithinStreak(data, today);
  const toGoal = Math.max(0, startWeightKg - goalWeightKg);
  const towardsGoal = latest ? Math.max(0, round1(startWeightKg - latest.kg)) : 0;
  const m = POINTS.milestone;
  const t = TARGETS.milestone;
  const { bodyWeight, distance } = data.settings.units;
  return goalSet(
    'milestone',
    [
      goal({
        id: 'first-5k',
        title: 'Run your first 5K',
        points: m.first5k,
        have: Math.min(longest, 5),
        need: 5,
        detail: `Best so far ${formatDistance(longest, distance)}`,
        tone: 'training',
        icon: 'flag',
      }),
      goal({
        id: 'first-10k',
        title: 'Run 10K in one go',
        points: m.first10k,
        have: Math.min(longest, 10),
        need: 10,
        detail: `Best so far ${formatDistance(longest, distance)}`,
        tone: 'training',
        icon: 'flag',
      }),
      goal({
        id: 'lose-5kg',
        title: `Lose ${formatWeightTarget(t.lossKg, bodyWeight)}`,
        points: m.lose5kg,
        have: Math.min(lost, t.lossKg),
        need: t.lossKg,
        detail: formatWeightProgress(lost, t.lossKg, bodyWeight),
        tone: 'training',
        icon: 'scale',
      }),
      ...checkpoints(data, lightestLost),
      goal({
        id: 'within-streak',
        title: `Within ${formatNumber(data.settings.calorieGoal)} kcal ${t.withinStreak} days in a row`,
        points: m.withinStreak,
        have: Math.min(streak.best, t.withinStreak),
        need: t.withinStreak,
        detail: `Current run: ${streak.current} ${streak.current === 1 ? 'day' : 'days'}`,
        tone: 'food',
        icon: 'calories',
      }),
      goal({
        id: 'goal-weight',
        title: `Reach ${formatBodyWeight(goalWeightKg, bodyWeight)} goal weight`,
        points: m.goalWeight,
        have: lightest <= goalWeightKg ? toGoal : Math.min(towardsGoal, toGoal),
        need: toGoal,
        detail: latest
          ? `${formatWeightChange(Math.max(0, latest.kg - goalWeightKg), bodyWeight)} to go`
          : 'Weigh in to start',
        tone: 'training',
        icon: 'scale',
      }),
    ],
    0,
  );
}

// ---------- Totals ----------

/** The first day anything was logged: the weigh-in from setting up, for a new install. */
export function firstDay(data: QuestData): IsoDate | undefined {
  const dates = [
    ...data.workouts.map((w) => w.date),
    ...data.calories.map((c) => c.date),
    ...data.weighIns.map((w) => w.date),
  ].sort();
  return dates[0];
}

/** Every point earned from the first entry to today, before treats. */
export function totalEarned(data: QuestData, today: IsoDate): number {
  const first = firstDay(data);
  if (first === undefined || first > today) {
    return earnedIn(milestones(data, today));
  }
  const days = dayRange(first, today);
  const weeks = [...new Set(days.map(startOfWeek))];
  const months = [...new Set(days.map(startOfMonth))];
  return (
    sum(days.map((d) => earnedIn(dailyGoals(data, d, today)))) +
    sum(weeks.map((w) => earnedIn(weeklyGoals(data, w, today)))) +
    sum(months.map((m) => earnedIn(monthlyGoals(data, m, today)))) +
    earnedIn(milestones(data, today))
  );
}

/** Days in a row with every daily goal done, ending yesterday (today's calories count at midnight). */
export function streak(data: QuestData, today: IsoDate): number {
  let count = 0;
  let day = addDays(today, -1);
  while (dailyGoals(data, day, today).isBonusEarned) {
    count += 1;
    day = addDays(day, -1);
  }
  return count;
}

export function pointsSummary(data: QuestData, today: IsoDate): PointsSummary {
  const earned = totalEarned(data, today);
  const spent = sum(data.redemptions.map((r) => r.cost));
  return {
    earned,
    spent,
    balance: earned - spent,
    level: Math.floor(earned / POINTS.perLevel) + 1,
    pointsIntoLevel: earned % POINTS.perLevel,
    pointsPerLevel: POINTS.perLevel,
    streak: streak(data, today),
  };
}
