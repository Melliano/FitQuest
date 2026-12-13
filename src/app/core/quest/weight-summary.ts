import type { QuestData } from '@core/models/quest.models';
import type { WeightSummary } from '@core/models/weight.models';
import type { IsoDate } from '@shared/models/iso-date.models';
import { formatDayMonth } from '@shared/util/dates';
import { formatBodyWeight, formatWeightChange } from '@shared/util/units';
import { projectGoal, trendOn, weeklyPace } from './weight';

/** Paces smaller than this read as level. */
const LEVEL_KG = 0.05;

/** The trend, pace and projection in a line each, or undefined before the first weigh-in. */
export function weightSummary(data: QuestData, today: IsoDate): WeightSummary | undefined {
  const unit = data.settings.units.bodyWeight;
  const trend = trendOn(data, today);
  if (trend === undefined) {
    return undefined;
  }
  const pace = weeklyPace(data, today);
  const projection = projectGoal(data, today);
  const goal = formatBodyWeight(data.settings.goalWeightKg, unit);
  let projected: string | undefined;
  if (projection.kind === 'on-the-way') {
    projected = `${goal} by ~${formatDayMonth(projection.date)}`;
  } else if (projection.kind === 'reached') {
    projected = 'Goal reached';
  }
  return {
    trend: formatBodyWeight(trend, unit),
    pace:
      pace === undefined || Math.abs(pace) < LEVEL_KG
        ? undefined
        : `${pace < 0 ? '▼' : '▲'} ${formatWeightChange(Math.abs(pace), unit)} a week`,
    projection: projected,
  };
}
