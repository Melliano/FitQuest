import type { QuestData, WeightGoalAim } from '@core/models/quest.models';
import type { WeightProjection } from '@core/models/weight.models';
import { projectGoal, trendLine, trendOn, weeklyPace, weightWeeks } from '@core/quest/weight';
import type { IsoDate } from '@shared/models/iso-date.models';
import type { WeightUnit } from '@shared/models/units.models';
import { assertNever } from '@shared/util/assert-never';
import { toLineChart } from '@shared/util/chart';
import { addDays, daysBetween, formatDayMonth, formatShortDate } from '@shared/util/dates';
import {
  bodyWeightInputUnit,
  bodyWeightToInput,
  formatBodyWeight,
  formatWeightChange,
} from '@shared/util/units';
import type { ProjectionVm, WeightRange, WeightStatVm, WeightVm } from './weight.models';

const RANGE_DAYS = { '4w': 28, '3m': 91 } as const;
const DAYS_PER_WEEK = 7;
/** Paces and changes smaller than this read as level. */
const LEVEL_KG = 0.05;

export const WEIGHT_RANGES: readonly { readonly id: WeightRange; readonly label: string }[] = [
  { id: '4w', label: '4 wk' },
  { id: '3m', label: '3 mo' },
  { id: 'all', label: 'All' },
];

export function parseWeightRange(id: string): WeightRange | undefined {
  return WEIGHT_RANGES.find((r) => r.id === id)?.id;
}

/** "−0.4", "+0.2" or "0.0" in the body-weight change unit, with a real minus sign. */
function signed(kg: number, unit: WeightUnit): string {
  const text = formatWeightChange(Math.abs(kg), unit).replace(/ (kg|lb)$/u, '');
  if (Math.abs(kg) < LEVEL_KG) {
    return text;
  }
  return `${kg < 0 ? '−' : '+'}${text}`;
}

function paceLine(pace: number | undefined, unit: WeightUnit): string {
  if (pace === undefined) {
    return 'Weigh in across two weeks to see your pace';
  }
  if (Math.abs(pace) < LEVEL_KG) {
    return 'Level over the last 4 weeks';
  }
  return `${pace < 0 ? '▼' : '▲'} ${formatWeightChange(Math.abs(pace), unit)} a week (last 4 weeks)`;
}

function versusTarget(date: IsoDate, aim: WeightGoalAim): string {
  if (aim.by === 'pace') {
    return '';
  }
  const weeks = Math.round(daysBetween(date, aim.date) / DAYS_PER_WEEK);
  const target = formatDayMonth(aim.date);
  if (weeks === 0) {
    return ` · right on your ${target} target`;
  }
  const count = `${Math.abs(weeks)} ${Math.abs(weeks) === 1 ? 'week' : 'weeks'}`;
  return ` · about ${count} ${weeks > 0 ? 'ahead of' : 'behind'} your ${target} target`;
}

export function toProjectionVm(
  projection: WeightProjection,
  goal: string,
  aim: WeightGoalAim,
): ProjectionVm {
  switch (projection.kind) {
    case 'on-the-way':
      return {
        head: 'If you keep this pace',
        main: `${goal} around ${formatShortDate(projection.date)}`,
        sub: `Likely between ${formatDayMonth(projection.earliest)} and ${formatDayMonth(projection.latest)}${versusTarget(projection.date, aim)}`,
      };
    case 'reached':
      return {
        head: 'Goal weight',
        main: `You've reached ${goal}`,
        sub: 'Set a new goal to keep going.',
      };
    case 'not-moving':
      return {
        head: 'If you keep this pace',
        main: `Not heading for ${goal} yet`,
        sub: 'Your trend has been level or rising over the last 4 weeks.',
      };
    case 'not-enough-data':
      return {
        head: 'Projection',
        main: 'Not enough weigh-ins yet',
        sub: 'Weigh in on a few days across two weeks to see when you’ll reach your goal.',
      };
    default:
      return assertNever(projection);
  }
}

function stats(
  data: QuestData,
  today: IsoDate,
  trend: number | undefined,
): readonly WeightStatVm[] {
  const unit = data.settings.units.bodyWeight;
  const first = [...data.weighIns].sort((a, b) => a.date.localeCompare(b.date)).at(0);
  const [week] = weightWeeks(data, today, 1);
  const goal = data.settings.goalWeightKg;
  return [
    {
      label: 'Lost so far',
      value:
        first && trend !== undefined
          ? formatWeightChange(Math.max(0, first.kg - trend), unit)
          : '–',
      sub: first ? `since ${formatDayMonth(first.date)}` : '',
    },
    {
      label: 'To go',
      value: trend === undefined ? '–' : formatWeightChange(Math.max(0, trend - goal), unit),
      sub: `to ${formatBodyWeight(goal, unit)}`,
    },
    {
      label: 'This week',
      value: week?.changeKg === undefined ? '–' : signed(week.changeKg, unit),
      sub: `${week?.weighIns ?? 0} ${week?.weighIns === 1 ? 'weigh-in' : 'weigh-ins'}`,
    },
  ];
}

export function toWeightVm(data: QuestData, range: WeightRange, today: IsoDate): WeightVm {
  const unit = data.settings.units.bodyWeight;
  const trend = trendOn(data, today);
  const goalText = formatBodyWeight(data.settings.goalWeightKg, unit);
  const from = range === 'all' ? undefined : addDays(today, -RANGE_DAYS[range]);
  const line = trendLine(data).filter((p) => from === undefined || p.date >= from);
  const last = [...data.weighIns].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  return {
    trend: trend === undefined ? '–' : formatBodyWeight(trend, unit),
    pace: paceLine(weeklyPace(data, today), unit),
    chart: toLineChart(
      line.map((p) => ({ label: formatDayMonth(p.date), value: bodyWeightToInput(p.kg, unit) })),
      (v) => `${Math.round(v)}`,
      'Trend weight',
      { label: `Goal ${goalText}`, value: bodyWeightToInput(data.settings.goalWeightKg, unit) },
    ),
    projection: toProjectionVm(projectGoal(data, today), goalText, data.settings.weightGoalAim),
    stats: stats(data, today, trend),
    inputUnit: bodyWeightInputUnit(unit),
    lastInput: last && bodyWeightToInput(last.kg, unit),
  };
}
