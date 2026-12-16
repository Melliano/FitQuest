import type {
  DayPoints,
  GoalProgress,
  PointsBreakdown,
  PointsFromSource,
  PointsSource,
} from '@core/models/points.models';
import type { Redemption } from '@core/models/quest.models';
import { goalIconSvg } from '@core/quest/icons';
import { POINTS, requiredGoals } from '@core/quest/rules';
import type { IsoDate } from '@shared/models/iso-date.models';
import type { GoalRowVm } from '@shared/ui/goal-row.models';
import type { LedgerRowVm, LedgerSwatch } from '@shared/ui/ledger.models';
import { assertNever } from '@shared/util/assert-never';
import {
  addDays,
  formatDayMonth,
  formatLongDate,
  formatShortDate,
  formatWeekday,
  startOfWeek,
} from '@shared/util/dates';
import { formatNumber, formatPoints } from '@shared/util/format';
import type { PointsDayVm, PointsVm } from './points.models';

function plural(count: number, one: string, many: string): string {
  return `${formatNumber(count)} ${count === 1 ? one : many}`;
}

const SWATCHES: Readonly<Record<PointsSource, LedgerSwatch>> = {
  missions: 'quest',
  bonuses: 'quest-line',
  weekly: 'warning',
  monthly: 'food',
  milestones: 'muted',
};

const NAMES: Readonly<Record<PointsSource, string>> = {
  missions: 'Daily missions',
  bonuses: 'All-done bonuses',
  weekly: 'Weekly goals',
  monthly: 'Monthly goals',
  milestones: 'Milestones',
};

function sourceDetail(from: PointsFromSource, reached: readonly GoalProgress[]): string {
  switch (from.source) {
    case 'missions':
      return 'Sessions, calories, steps and new bests';
    case 'bonuses':
      return `${plural(from.count, 'day', 'days')} with every mission done · ${formatPoints(POINTS.dailyBonus)} each`;
    case 'weekly':
    case 'monthly':
      return `${plural(from.count, 'goal', 'goals')} met`;
    case 'milestones':
      return reached.length === 0
        ? 'None reached yet'
        : reached.map((m) => `${m.title} ${formatPoints(m.points)}`).join(' · ');
    default:
      return assertNever(from.source);
  }
}

/** Weekly, monthly and milestone rows open Goals on that period; day points are listed below. */
function sourceLink(source: PointsSource): Pick<LedgerRowVm, 'link' | 'queryParams'> {
  switch (source) {
    case 'missions':
    case 'bonuses':
      return {};
    case 'weekly':
    case 'monthly':
      return { link: '../goals', queryParams: { period: source } };
    case 'milestones':
      return { link: '../goals', queryParams: { period: 'milestone' } };
    default:
      return assertNever(source);
  }
}

function toSourceRow(from: PointsFromSource, reached: readonly GoalProgress[]): LedgerRowVm {
  return {
    id: from.source,
    title: NAMES[from.source],
    detail: sourceDetail(from, reached),
    points: formatNumber(from.points),
    tone: 'plain',
    lead: { kind: 'swatch', swatch: SWATCHES[from.source] },
    ...sourceLink(from.source),
  };
}

/** "Run + Back & biceps", "Rest day": the sessions done, by their short names. */
function dayTitle(day: DayPoints): string {
  const done = day.goals.goals.filter((g) => g.isDone);
  if (done.some((g) => g.id === 'rest')) {
    return 'Rest day';
  }
  const sessions = done
    .filter((g) => g.id.startsWith('session-') || g.id.startsWith('extra-'))
    .map((g) => g.title.split(' · ')[0] ?? g.title);
  return sessions.length > 0 ? sessions.join(' + ') : 'No sessions done';
}

function dayDetail(day: DayPoints, isToday: boolean): string {
  const required = requiredGoals(day.goals);
  const done = required.filter((g) => g.isDone).length;
  const progress =
    day.bonus > 0 ? 'Every mission done · bonus' : `${done} of ${required.length} missions done`;
  return isToday ? `So far · ${progress}` : progress;
}

function toDayRow(day: DayPoints, today: IsoDate): LedgerRowVm {
  const isToday = day.date === today;
  return {
    id: day.date,
    title: isToday ? 'Today' : dayTitle(day),
    detail: dayDetail(day, isToday),
    points: formatPoints(day.total),
    tone: day.total > 0 ? 'earned' : 'plain',
    lead: {
      kind: 'date',
      top: formatWeekday(day.date).toUpperCase(),
      bottom: formatDayMonth(day.date).split(' ')[0] ?? '',
    },
    link: day.date,
    label: `${formatLongDate(day.date)}, ${formatPoints(day.total)} points`,
  };
}

function toTreatRow(treat: Redemption): LedgerRowVm {
  return {
    id: treat.id,
    title: treat.title,
    detail: formatShortDate(treat.date),
    points: formatPoints(-treat.cost),
    tone: 'spent',
  };
}

/**
 * "Your points". Days come a week at a time, newest first: `weeks` is how many weeks to show,
 * 1 for this week alone.
 */
export function toPointsVm(breakdown: PointsBreakdown, today: IsoDate, weeks: number): PointsVm {
  const from = addDays(startOfWeek(today), -7 * (Math.max(1, weeks) - 1));
  const shown = breakdown.days.filter((d) => d.date >= from);
  const thisWeek = breakdown.days.filter((d) => d.date >= startOfWeek(today));
  const first = breakdown.days.at(-1)?.date;
  const earned = formatNumber(breakdown.earned);
  return {
    balance: formatNumber(breakdown.balance),
    earned,
    earnedLabel: first === undefined ? 'earned so far' : `earned since ${formatDayMonth(first)}`,
    spent: formatNumber(breakdown.spent),
    sourcesTitle: `Where the ${earned} came from`,
    bar: breakdown.sources.map((s) => ({
      id: s.source,
      share: s.points,
      swatch: SWATCHES[s.source],
    })),
    barLabel: breakdown.sources
      .map((s) => `${NAMES[s.source]} ${formatNumber(s.points)}`)
      .join(', '),
    sources: breakdown.sources.map((s) => toSourceRow(s, breakdown.milestones)),
    daysNote: `This week · ${formatNumber(thisWeek.reduce((t, d) => t + d.total, 0))} so far`,
    days: shown.map((d) => toDayRow(d, today)),
    hasEarlier: breakdown.days.length > shown.length,
    treats: breakdown.redemptions.map(toTreatRow),
  };
}

function toMissionRow(goal: GoalProgress): GoalRowVm {
  return {
    id: goal.id,
    title: goal.title,
    detail: goal.isPending ? `${goal.detail} · counts at midnight` : goal.detail,
    points: formatPoints(goal.points),
    isDone: goal.isDone,
    tone: goal.tone,
    icon: goalIconSvg(goal.icon, goal.isDone),
  };
}

/** One day, mission by mission, with what each paid and the bonus. */
export function toPointsDayVm(day: DayPoints, today: IsoDate): PointsDayVm {
  const required = requiredGoals(day.goals);
  const done = required.filter((g) => g.isDone).length;
  const longDay = formatLongDate(day.date).split(' ')[0] ?? '';
  return {
    eyebrow: formatShortDate(day.date),
    title: day.date === today ? 'Today' : longDay,
    total: formatPoints(day.total),
    missions: day.goals.goals.map(toMissionRow),
    bonus: {
      id: 'bonus',
      title: 'Every mission done',
      detail: day.goals.isBonusEarned
        ? `All ${required.length} done`
        : `${done} of ${required.length} done`,
      points: formatPoints(day.goals.bonus),
      tone: day.goals.isBonusEarned ? 'earned' : 'plain',
    },
  };
}
