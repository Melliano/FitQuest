/**
 * Weight maths: the trend line, week-by-week averages and when the goal weight will be reached.
 * Worked out from the weigh-ins every time, never stored.
 */
import type { QuestData, WeighIn, WeightGoalAim } from '@core/models/quest.models';
import type { WeightGoalPlan, WeightProjection, WeightWeek } from '@core/models/weight.models';
import type { IsoDate } from '@shared/models/iso-date.models';
import { addDays, dayRange, daysBetween, startOfWeek } from '@shared/util/dates';
import { caloriesOn, isWithinGoal, round1 } from './rules';

/** The trend on a day is the average of the weigh-ins in the week up to it. */
const TREND_DAYS = 7;
/** The pace is the slope of the weigh-ins over the last four weeks. */
const PACE_DAYS = 28;
const DAYS_PER_WEEK = 7;
/** A pace slower than this, either way, counts as not moving. */
const STILL_KG_PER_WEEK = 0.05;
/** The likely range runs from a quarter faster to a quarter slower than the current pace. */
const FASTER = 1.25;
const SLOWER = 0.75;
/** About 7,700 kcal is 1 kg of body fat. */
const KCAL_PER_KG = 7700;
const KCAL_ROUNDING = 10;
const HUNDREDTHS = 100;

function average(values: readonly number[]): number {
  return values.reduce((total, v) => total + v, 0) / values.length;
}

function sorted(weighIns: readonly WeighIn[]): readonly WeighIn[] {
  return [...weighIns].sort((a, b) => a.date.localeCompare(b.date));
}

/** The smoothed weight on `day`: the week's average, or the last weigh-in before a quiet week. */
export function trendOn(data: QuestData, day: IsoDate): number | undefined {
  const upTo = sorted(data.weighIns).filter((w) => w.date <= day);
  const week = upTo.filter((w) => w.date > addDays(day, -TREND_DAYS));
  if (week.length > 0) {
    return round1(average(week.map((w) => w.kg)));
  }
  return upTo.at(-1)?.kg;
}

/** The trend at each weigh-in, oldest first: the line on the weight chart. */
export function trendLine(data: QuestData): readonly { date: IsoDate; kg: number }[] {
  return sorted(data.weighIns).flatMap((w) => {
    const kg = trendOn(data, w.date);
    return kg === undefined ? [] : [{ date: w.date, kg }];
  });
}

/**
 * Kg a week over the last four weeks, from a straight line through the weigh-ins (negative is
 * losing). Undefined until there are two weigh-ins at least a week apart.
 */
export function weeklyPace(data: QuestData, today: IsoDate): number | undefined {
  const recent = sorted(data.weighIns).filter(
    (w) => w.date <= today && w.date > addDays(today, -PACE_DAYS),
  );
  const first = recent[0];
  const last = recent.at(-1);
  if (
    first === undefined ||
    last === undefined ||
    daysBetween(first.date, last.date) < DAYS_PER_WEEK
  ) {
    return undefined;
  }
  const xs = recent.map((w) => daysBetween(first.date, w.date));
  const ys = recent.map((w) => w.kg);
  const meanX = average(xs);
  const meanY = average(ys);
  const covariance = xs.reduce(
    (total, x, i) => total + (x - meanX) * ((ys[i] ?? meanY) - meanY),
    0,
  );
  const variance = xs.reduce((total, x) => total + (x - meanX) * (x - meanX), 0);
  return Math.round((covariance / variance) * DAYS_PER_WEEK * HUNDREDTHS) / HUNDREDTHS;
}

/** The `count` weeks up to this one, newest first, each with its calories. */
export function weightWeeks(data: QuestData, today: IsoDate, count: number): readonly WeightWeek[] {
  const thisWeek = startOfWeek(today);
  const starts = Array.from({ length: count + 1 }, (_, i) => addDays(thisWeek, -DAYS_PER_WEEK * i));
  const averages = starts.map((start) => {
    const end = addDays(start, DAYS_PER_WEEK - 1);
    const kgs = data.weighIns.filter((w) => w.date >= start && w.date <= end).map((w) => w.kg);
    return kgs.length > 0 ? round1(average(kgs)) : undefined;
  });
  return starts.slice(0, count).flatMap((start, i) => {
    const averageKg = averages[i];
    if (averageKg === undefined) {
      return [];
    }
    const previous = averages[i + 1];
    const days = dayRange(start, addDays(start, DAYS_PER_WEEK - 1)).filter((d) => d <= today);
    const kcals = days.flatMap((d) => caloriesOn(data, d)?.kcal ?? []);
    return [
      {
        start,
        averageKg,
        changeKg: previous === undefined ? undefined : round1(averageKg - previous),
        weighIns: data.weighIns.filter((w) => days.includes(w.date)).length,
        averageKcal: kcals.length > 0 ? Math.round(average(kcals)) : undefined,
        withinDays: days.filter((d) => isWithinGoal(data, d, today)).length,
        loggedDays: kcals.length,
      },
    ];
  });
}

function weeksToDate(today: IsoDate, weeks: number): IsoDate {
  return addDays(today, Math.round(weeks * DAYS_PER_WEEK));
}

/** When the trend reaches the goal weight at the current pace, with a likely range. */
export function projectGoal(data: QuestData, today: IsoDate): WeightProjection {
  const trend = trendOn(data, today);
  const goal = data.settings.goalWeightKg;
  const lightest = Math.min(Infinity, ...data.weighIns.map((w) => w.kg));
  if (trend === undefined) {
    return { kind: 'not-enough-data' };
  }
  if (trend <= goal || lightest <= goal) {
    return { kind: 'reached' };
  }
  const pace = weeklyPace(data, today);
  if (pace === undefined) {
    return { kind: 'not-enough-data' };
  }
  if (pace > -STILL_KG_PER_WEEK) {
    return { kind: 'not-moving' };
  }
  const toGo = trend - goal;
  const loss = -pace;
  return {
    kind: 'on-the-way',
    date: weeksToDate(today, toGo / loss),
    earliest: weeksToDate(today, toGo / (loss * FASTER)),
    latest: weeksToDate(today, toGo / (loss * SLOWER)),
  };
}

function kcalPerDay(kgPerWeek: number): number {
  const kcal = (kgPerWeek * KCAL_PER_KG) / DAYS_PER_WEEK;
  return Math.round(kcal / KCAL_ROUNDING) * KCAL_ROUNDING;
}

/** What `aim` asks for from `fromKg` (usually the trend) to the goal weight. */
export function goalPlan(
  aim: WeightGoalAim,
  fromKg: number,
  goalKg: number,
  today: IsoDate,
): WeightGoalPlan {
  const toGo = Math.max(0, fromKg - goalKg);
  if (aim.by === 'pace') {
    return {
      kgPerWeek: aim.kgPerWeek,
      kcalPerDay: kcalPerDay(aim.kgPerWeek),
      date: weeksToDate(today, toGo / aim.kgPerWeek),
    };
  }
  const weeks = Math.max(1, daysBetween(today, aim.date)) / DAYS_PER_WEEK;
  const kgPerWeek = Math.round((toGo / weeks) * HUNDREDTHS) / HUNDREDTHS;
  return { kgPerWeek, kcalPerDay: kcalPerDay(kgPerWeek), date: aim.date };
}
