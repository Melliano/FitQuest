import type { QuestData } from '@core/models/quest.models';
import { caloriesOn, POINTS } from '@core/quest/rules';
import type { IsoDate } from '@shared/models/iso-date.models';
import { addDays, formatShortDate, startOfWeek } from '@shared/util/dates';
import { formatNumber, toPercent } from '@shared/util/format';
import type { WeekChartBarVm, WeekChartVm } from '../ui/week-chart.models';
import type { CaloriesVm } from './calories.models';

const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function weekChart(data: QuestData, today: IsoDate): WeekChartVm {
  const goal = data.settings.calorieGoal;
  const monday = startOfWeek(today);
  const days = LETTERS.map((letter, index) => {
    const date = addDays(monday, index);
    return { date, letter, name: DAY_NAMES[index] ?? '', kcal: caloriesOn(data, date)?.kcal };
  });
  // Leave headroom above the goal line and the biggest day.
  const top = Math.max(goal * 1.25, ...days.map((d) => d.kcal ?? 0));
  const bars: WeekChartBarVm[] = days.map((d) => {
    let state: WeekChartBarVm['state'];
    if (d.kcal === undefined) {
      state = 'empty';
    } else if (d.kcal > goal) {
      state = 'over';
    } else {
      state = d.date === today ? 'today' : 'within';
    }
    return { date: d.date, letter: d.letter, percent: toPercent(d.kcal ?? 0, top), state };
  });
  const past = days.filter((d) => d.date < today && d.kcal !== undefined);
  const within = past.filter((d) => (d.kcal ?? 0) <= goal).length;
  const logged = days.filter((d) => d.kcal !== undefined);
  return {
    bars,
    goalPercent: toPercent(goal, top),
    summary: `${within} of ${past.length} ${past.length === 1 ? 'day' : 'days'} within`,
    label:
      logged.length === 0
        ? 'No calories logged this week yet'
        : `Daily calories this week: ${logged
            .map(
              (d) => `${d.name} ${formatNumber(d.kcal ?? 0)}${d.date === today ? ' so far' : ''}`,
            )
            .join(', ')}`,
    withinLabel: `Within ${formatNumber(goal)}`,
  };
}

export function toCaloriesVm(data: QuestData, today: IsoDate): CaloriesVm {
  const goal = data.settings.calorieGoal;
  const kcal = caloriesOn(data, today)?.kcal;
  const eaten = kcal ?? 0;
  const isOver = eaten > goal;
  let status: string;
  if (kcal === undefined) {
    status = 'Nothing logged yet today';
  } else if (isOver) {
    status = `${formatNumber(eaten - goal)} kcal over today`;
  } else {
    status = `${formatNumber(goal - eaten)} kcal left today`;
  }
  return {
    date: formatShortDate(today),
    ring: {
      value: formatNumber(eaten),
      caption: `of ${formatNumber(goal)} kcal`,
      percent: toPercent(eaten, goal),
      isOver,
      label: `${formatNumber(eaten)} of ${formatNumber(goal)} kcal today`,
    },
    status,
    isOver,
    reward: `Stay within ${formatNumber(goal)} for +${POINTS.withinCalories} pts`,
    loggedKcal: kcal,
    chart: weekChart(data, today),
  };
}
