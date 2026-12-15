import type { QuestData } from '@core/models/quest.models';
import type { WeightPeriod } from '@core/models/weight.models';
import { weightMonths, weightWeeks } from '@core/quest/weight';
import type { IsoDate } from '@shared/models/iso-date.models';
import type { WeightUnit } from '@shared/models/units.models';
import { addDays, formatDayMonth, formatMonth, startOfMonth } from '@shared/util/dates';
import { formatNumber, formatOneDecimal } from '@shared/util/format';
import { bodyWeightInputUnit, bodyWeightToInput } from '@shared/util/units';
import type { HistoryView, PeriodBarVm, PeriodRowVm, WeightPeriodsVm } from './weight.models';

/** How many weeks the Week view looks back over. */
export const WEEKS_SHOWN = 12;
/** A week counts as "within" when the calorie goal was kept on at least this many days. */
const GOOD_WEEK_DAYS = 5;
const FULL = 100;
const TENTHS = 10;
const DAYS_PER_WEEK = 7;

/** "−0.4" or "+0.2" in the change unit, with a real minus sign. */
function signed(kg: number, unit: WeightUnit): string {
  const text = formatOneDecimal(Math.abs(bodyWeightToInput(kg, unit)));
  return `${kg < 0 ? '−' : '+'}${text}`;
}

function averageOf(values: readonly number[]): number | undefined {
  return values.length === 0 ? undefined : values.reduce((t, v) => t + v, 0) / values.length;
}

function changes(periods: readonly WeightPeriod[]): readonly number[] {
  return periods.flatMap((w) => (w.changeKg === undefined ? [] : [w.changeKg]));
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

/** The switch at the top of History. */
export const HISTORY_VIEWS: readonly { readonly id: HistoryView; readonly label: string }[] = [
  { id: 'day', label: 'Day' },
  { id: 'week', label: 'Week' },
  { id: 'month', label: 'Month' },
];

export function parseHistoryView(id: string): HistoryView | undefined {
  return HISTORY_VIEWS.find((v) => v.id === id)?.id;
}

/** The month a week or month row opens on the Day view: the week's last day, or today. */
function monthOf(start: IsoDate, isWeek: boolean, today: IsoDate): IsoDate {
  const end = addDays(start, DAYS_PER_WEEK - 1);
  return isWeek ? startOfMonth(end < today ? end : today) : start;
}

/** History by week (the last 12) or by month (all of them): averages next to calories. */
export function toWeightPeriodsVm(
  data: QuestData,
  today: IsoDate,
  view: Exclude<HistoryView, 'day'>,
): WeightPeriodsVm {
  const unit = data.settings.units.bodyWeight;
  const isWeek = view === 'week';
  const periods = isWeek ? weightWeeks(data, today, WEEKS_SHOWN) : weightMonths(data, today);
  const [current] = periods;
  const tallest = Math.max(0, ...changes(periods).map(Math.abs));
  const average = averageOf(changes(periods));
  const bars = [...periods].reverse().flatMap((p): PeriodBarVm[] =>
    p.changeKg === undefined
      ? []
      : [
          {
            key: p.start,
            value: signed(p.changeKg, unit),
            height: tallest === 0 ? 0 : Math.round((Math.abs(p.changeKg) / tallest) * FULL),
            isGain: p.changeKg > 0,
            isCurrent: p === current,
          },
        ],
  );
  return {
    heading: `Change each ${view} (${bodyWeightInputUnit(unit)})`,
    averageChange: average === undefined ? undefined : `Avg ${signed(average, unit)}`,
    firstColumn: isWeek ? 'Week of' : 'Month',
    listLabel: isWeek ? 'Weeks' : 'Months',
    bars,
    insight: isWeek ? insight(data, periods, unit) : undefined,
    rows: periods.map((p): PeriodRowVm => ({
      key: p.start,
      month: monthOf(p.start, isWeek, today),
      openLabel: isWeek
        ? `See each day in the week of ${formatDayMonth(p.start)}`
        : `See each day in ${formatMonth(p.start)}`,
      label: isWeek ? formatDayMonth(p.start) : formatMonth(p.start),
      weighIns: `${p.weighIns} ${p.weighIns === 1 ? 'weigh-in' : 'weigh-ins'}`,
      average: formatOneDecimal(bodyWeightToInput(p.averageKg, unit)),
      change: p.changeKg === undefined ? '–' : signed(p.changeKg, unit),
      isGain: (p.changeKg ?? 0) > 0,
      kcal: p.averageKcal === undefined ? '–' : formatNumber(p.averageKcal),
      within: `${p.withinDays} of ${p.loggedDays} within`,
      isCurrent: p === current,
    })),
    empty: isWeek ? 'No weigh-ins in the last 12 weeks yet.' : 'No weigh-ins yet.',
  };
}
