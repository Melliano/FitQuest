import type { QuestData } from '@core/models/quest.models';
import type { WeightPeriod } from '@core/models/weight.models';
import { weightWeeks } from '@core/quest/weight';
import type { IsoDate } from '@shared/models/iso-date.models';
import type { WeightUnit } from '@shared/models/units.models';
import { formatDayMonth } from '@shared/util/dates';
import { formatNumber, formatOneDecimal } from '@shared/util/format';
import { bodyWeightInputUnit, bodyWeightToInput } from '@shared/util/units';
import type { WeekBarVm, WeekRowVm, WeightWeeksVm } from './weight.models';

/** How many weeks the page looks back over. */
export const WEEKS_SHOWN = 12;
/** A week counts as "within" when the calorie goal was kept on at least this many days. */
const GOOD_WEEK_DAYS = 5;
const FULL = 100;
const TENTHS = 10;

/** "−0.4" or "+0.2" in the change unit, with a real minus sign. */
function signed(kg: number, unit: WeightUnit): string {
  const text = formatOneDecimal(Math.abs(bodyWeightToInput(kg, unit)));
  return `${kg < 0 ? '−' : '+'}${text}`;
}

function averageOf(values: readonly number[]): number | undefined {
  return values.length === 0 ? undefined : values.reduce((t, v) => t + v, 0) / values.length;
}

function changes(weeks: readonly WeightPeriod[]): readonly number[] {
  return weeks.flatMap((w) => (w.changeKg === undefined ? [] : [w.changeKg]));
}

function insight(
  data: QuestData,
  weeks: readonly WeightPeriod[],
  unit: WeightUnit,
): string | undefined {
  const good = averageOf(changes(weeks.filter((w) => w.withinDays >= GOOD_WEEK_DAYS)));
  const other = averageOf(changes(weeks.filter((w) => w.withinDays < GOOD_WEEK_DAYS)));
  if (good === undefined || other === undefined) {
    return undefined;
  }
  const change = (kg: number): string =>
    `${signed(Math.round(kg * TENTHS) / TENTHS, unit)} ${bodyWeightInputUnit(unit)}`;
  return `Weeks within ${formatNumber(data.settings.calorieGoal)} kcal on ${GOOD_WEEK_DAYS}+ days: ${change(good)} on average. Other weeks: ${change(other)}.`;
}

export function toWeightWeeksVm(data: QuestData, today: IsoDate): WeightWeeksVm {
  const unit = data.settings.units.bodyWeight;
  const weeks = weightWeeks(data, today, WEEKS_SHOWN);
  const [thisWeek] = weeks;
  const tallest = Math.max(0, ...changes(weeks).map(Math.abs));
  const average = averageOf(changes(weeks));
  const bars = [...weeks].reverse().flatMap((w): WeekBarVm[] =>
    w.changeKg === undefined
      ? []
      : [
          {
            key: w.start,
            value: signed(w.changeKg, unit),
            height: tallest === 0 ? 0 : Math.round((Math.abs(w.changeKg) / tallest) * FULL),
            isGain: w.changeKg > 0,
            isThisWeek: w === thisWeek,
          },
        ],
  );
  return {
    heading: `Change each week (${bodyWeightInputUnit(unit)})`,
    averageChange: average === undefined ? undefined : `Avg ${signed(average, unit)}`,
    bars,
    insight: insight(data, weeks, unit),
    rows: weeks.map((w): WeekRowVm => ({
      key: w.start,
      week: formatDayMonth(w.start),
      weighIns: `${w.weighIns} ${w.weighIns === 1 ? 'weigh-in' : 'weigh-ins'}`,
      average: formatOneDecimal(bodyWeightToInput(w.averageKg, unit)),
      change: w.changeKg === undefined ? '–' : signed(w.changeKg, unit),
      isGain: (w.changeKg ?? 0) > 0,
      kcal: w.averageKcal === undefined ? '–' : formatNumber(w.averageKcal),
      within: `${w.withinDays} of ${w.loggedDays} within`,
      isThisWeek: w === thisWeek,
    })),
  };
}
