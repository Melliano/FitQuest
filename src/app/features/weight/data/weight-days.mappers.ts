import type { QuestData } from '@core/models/quest.models';
import type { WeightDay } from '@core/models/weight.models';
import { weightDays } from '@core/quest/weight';
import type { IsoDate } from '@shared/models/iso-date.models';
import type { WeightUnit } from '@shared/models/units.models';
import { toLineChart } from '@shared/util/chart';
import {
  addDays,
  formatDayMonth,
  formatLongDate,
  formatMonthYear,
  formatShortDate,
  formatWeekday,
  startOfMonth,
  startOfWeek,
} from '@shared/util/dates';
import { formatOneDecimal } from '@shared/util/format';
import { bodyWeightInputUnit, bodyWeightToInput } from '@shared/util/units';
import { canLogOn } from '@core/quest/backfill';
import type { DayRowVm } from '../ui/weight-day-row.models';
import type { DayWeekVm, WeightDaysVm, WeightStatVm } from './weight.models';

const DAYS_PER_WEEK = 7;
/** Far enough past the 1st to be in the next month, whatever its length. */
const INTO_NEXT_MONTH = 35;

function kgText(kg: number, unit: WeightUnit): string {
  return formatOneDecimal(bodyWeightToInput(kg, unit));
}

/** "−0.4" or "+0.2", with a real minus sign. */
function signed(kg: number, unit: WeightUnit): string {
  return `${kg < 0 ? '−' : '+'}${kgText(Math.abs(kg), unit)}`;
}

function averageOf(values: readonly number[]): number | undefined {
  return values.length === 0 ? undefined : values.reduce((t, v) => t + v, 0) / values.length;
}

function weighedIn(days: readonly WeightDay[]): readonly { date: IsoDate; kg: number }[] {
  return days.flatMap((d) => (d.kg === undefined ? [] : [{ date: d.date, kg: d.kg }]));
}

function toDayRow(d: WeightDay, today: IsoDate, unit: WeightUnit): DayRowVm {
  const unitText = bodyWeightInputUnit(unit);
  const change = d.changeKg;
  const said =
    change === undefined || change === 0
      ? ''
      : `, ${change < 0 ? 'down' : 'up'} ${kgText(Math.abs(change), unit)}`;
  return {
    key: d.date,
    weekday: d.date === today ? 'Today' : formatWeekday(d.date),
    date: formatDayMonth(d.date),
    weight: d.kg === undefined ? undefined : kgText(d.kg, unit),
    change: change === undefined ? '–' : signed(change, unit),
    isGain: (change ?? 0) > 0,
    trend: d.trendKg === undefined ? '' : `trend ${kgText(d.trendKg, unit)}`,
    isLow: d.isLow,
    unit: unitText,
    canFix: d.kg !== undefined && canLogOn(d.date, today),
    input: d.kg === undefined ? undefined : bodyWeightToInput(d.kg, unit),
    label:
      d.kg === undefined
        ? `${formatLongDate(d.date)}, no weigh-in`
        : `${formatLongDate(d.date)}, ${kgText(d.kg, unit)} ${unitText}${said}${d.isLow ? ', a new low' : ''}${canLogOn(d.date, today) ? ', tap to fix' : ''}`,
  };
}

function toWeeks(
  data: QuestData,
  days: readonly WeightDay[],
  today: IsoDate,
  unit: WeightUnit,
): readonly DayWeekVm[] {
  const starts = [...new Set(days.map((d) => startOfWeek(d.date)))];
  return starts.map((start) => {
    const whole = weightDays(data, start, addDays(start, DAYS_PER_WEEK - 1), today);
    const kgs = weighedIn(whole).map((w) => w.kg);
    const average = averageOf(kgs);
    return {
      key: start,
      title: start === startOfWeek(today) ? 'This week' : `Week of ${formatDayMonth(start)}`,
      meta: `${kgs.length} of ${whole.length} days${average === undefined ? '' : ` · avg ${kgText(average, unit)}`}`,
      days: days.filter((d) => startOfWeek(d.date) === start).map((d) => toDayRow(d, today, unit)),
    };
  });
}

function toStats(days: readonly WeightDay[], unit: WeightUnit): readonly WeightStatVm[] {
  const ins = weighedIn(days);
  const lightest = ins.reduce<(typeof ins)[number] | undefined>(
    (best, w) => (best === undefined || w.kg < best.kg ? w : best),
    undefined,
  );
  const heaviest = ins.reduce<(typeof ins)[number] | undefined>(
    (worst, w) => (worst === undefined || w.kg > worst.kg ? w : worst),
    undefined,
  );
  const average = averageOf(ins.map((w) => w.kg));
  const unitText = bodyWeightInputUnit(unit);
  return [
    { label: 'Days', value: `${ins.length}/${days.length}`, sub: 'weighed in' },
    { label: 'Average', value: average === undefined ? '–' : kgText(average, unit), sub: unitText },
    {
      label: 'Lightest',
      value: lightest === undefined ? '–' : kgText(lightest.kg, unit),
      sub: lightest === undefined ? '' : formatShortDate(lightest.date),
    },
    {
      label: 'Heaviest',
      value: heaviest === undefined ? '–' : kgText(heaviest.kg, unit),
      sub: heaviest === undefined ? '' : formatShortDate(heaviest.date),
    },
  ];
}

/** History's Day view for the month that starts on `month`: each day, newest first. */
export function toWeightDaysVm(data: QuestData, today: IsoDate, month: IsoDate): WeightDaysVm {
  const unit = data.settings.units.bodyWeight;
  const start = startOfMonth(month);
  const nextStart = startOfMonth(addDays(start, INTO_NEXT_MONTH));
  const days = weightDays(data, start, addDays(nextStart, -1), today);
  const first = [...data.weighIns].sort((a, b) => a.date.localeCompare(b.date)).at(0);
  const firstMonth = first === undefined ? startOfMonth(today) : startOfMonth(first.date);
  const ins = [...weighedIn(days)].reverse();
  return {
    title: formatMonthYear(start),
    previous: start > firstMonth ? startOfMonth(addDays(start, -1)) : undefined,
    next: nextStart <= today ? nextStart : undefined,
    chart: toLineChart(
      ins.map((w) => ({ label: formatDayMonth(w.date), value: bodyWeightToInput(w.kg, unit) })),
      (v) => formatOneDecimal(v),
      `Weigh-ins in ${formatMonthYear(start)}`,
    ),
    stats: toStats(days, unit),
    weeks: toWeeks(data, days, today, unit),
  };
}
