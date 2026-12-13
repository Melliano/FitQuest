import type { QuestData } from '@core/models/quest.models';
import { loggableDays } from '@core/quest/backfill';
import { caloriesOn, POINTS } from '@core/quest/rules';
import type { IsoDate } from '@shared/models/iso-date.models';
import { addDays, formatShortDate, startOfWeek } from '@shared/util/dates';
import { formatNumber, toPercent } from '@shared/util/format';
import type { DayPickerDayVm } from '@shared/ui/day-picker.models';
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

const LONG_DATE = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
});

/** The last week of days to pick from, with the days nothing was logged picked out. */
function pickerDays(data: QuestData, today: IsoDate): readonly DayPickerDayVm[] {
  const goal = data.settings.calorieGoal;
  return loggableDays(today).map((date) => {
    const kcal = caloriesOn(data, date)?.kcal;
    const isToday = date === today;
    let state: DayPickerDayVm['state'];
    if (kcal === undefined) {
      state = isToday ? 'open' : 'missing';
    } else {
      state = kcal > goal ? 'over' : 'logged';
    }
    const spoken = LONG_DATE.format(new Date(`${date}T12:00:00Z`));
    return {
      date,
      label: isToday ? 'Today' : formatShortDate(date).charAt(0),
      number: String(Number(date.slice(8))),
      state,
      description: `${isToday ? 'Today, ' : ''}${spoken}, ${
        kcal === undefined ? 'not logged' : `${formatNumber(kcal)} kcal`
      }`,
    };
  });
}

/** Calories for `day`: today, or a missed day being filled in. */
export function toCaloriesVm(data: QuestData, today: IsoDate, day: IsoDate = today): CaloriesVm {
  const goal = data.settings.calorieGoal;
  const kcal = caloriesOn(data, day)?.kcal;
  const eaten = kcal ?? 0;
  const isOver = eaten > goal;
  const isToday = day === today;
  const name = isToday ? 'today' : formatShortDate(day);
  let status: string;
  if (kcal === undefined) {
    status = isToday ? 'Nothing logged yet today' : `Nothing logged for ${name}`;
  } else if (isOver) {
    status = `${formatNumber(eaten - goal)} kcal over ${isToday ? 'today' : 'that day'}`;
  } else {
    status = isToday ? `${formatNumber(goal - eaten)} kcal left today` : 'Within your goal';
  }
  const days = pickerDays(data, today);
  const missed = days.filter((d) => d.state === 'missing');
  const firstMissed = missed[0];
  return {
    date: isToday ? formatShortDate(today) : `Filling in ${formatShortDate(day)}`,
    day,
    isToday,
    savedName: isToday ? 'Calories' : formatShortDate(day),
    days,
    missed:
      firstMissed === undefined
        ? undefined
        : {
            label: `${missed.length} ${missed.length === 1 ? 'day' : 'days'} not logged`,
            first: firstMissed.date,
          },
    ring: {
      value: formatNumber(eaten),
      caption: `of ${formatNumber(goal)} kcal`,
      percent: toPercent(eaten, goal),
      isOver,
      label: `${formatNumber(eaten)} of ${formatNumber(goal)} kcal ${isToday ? 'today' : `on ${name}`}`,
    },
    status,
    isOver,
    reward: isToday
      ? `Stay within ${formatNumber(goal)} for +${POINTS.withinCalories} pts`
      : `Counts for ${name}, as if you'd logged it on time`,
    inputLabel: isToday ? "Today's total from your food app" : `${name}'s total from your food app`,
    loggedKcal: kcal,
    chart: weekChart(data, today),
  };
}
