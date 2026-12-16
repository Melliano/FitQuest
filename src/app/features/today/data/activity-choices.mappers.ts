import type { ActivityId, QuestData } from '@core/models/quest.models';
import type { ActivityChoiceVm, ActivityGroupVm } from '@shared/ui/activity-sheet.models';
import { formatPoints } from '@shared/util/format';
import { MILES_PER_KM } from '@shared/util/units';
import {
  activityInfo,
  CARDIO_ACTIVITIES,
  isCardioActivity,
  LIFT_ACTIVITIES,
  TIMED_ACTIVITIES,
} from '@core/quest/activities';
import { goalIconSvg } from '@core/quest/icons';
import { SESSION_POINTS } from '@core/quest/sessions';

/** "+60", "+10 per km" (or per mi), "+60 at 30 min": what an activity earns. */
function earns(data: QuestData, id: ActivityId): string {
  const info = activityInfo(data, id);
  if (info.kind === 'lift') {
    return formatPoints(SESSION_POINTS.lift);
  }
  if (info.kind === 'timed') {
    return `${formatPoints(SESSION_POINTS.timed)} at ${info.targetMinutes} min`;
  }
  const unit = data.settings.units.distance;
  const perKm = isCardioActivity(id) ? SESSION_POINTS.perKm[id] : 0;
  const perUnit = unit === 'km' ? perKm : Math.round(perKm / MILES_PER_KM);
  return `${formatPoints(perUnit)} per ${unit}`;
}

function choice(data: QuestData, id: ActivityId): ActivityChoiceVm {
  const info = activityInfo(data, id);
  return { id, label: info.name, detail: earns(data, id), icon: goalIconSvg(info.icon) };
}

/**
 * Every activity to pick from, in groups: lift days, cardio (points per km), mind and body
 * (points at a time), and the person's own when they have any.
 */
export function activityGroups(data: QuestData): readonly ActivityGroupVm[] {
  const own = data.activities.map((a) => choice(data, a.id));
  return [
    { id: 'lifting', title: 'Lifting', choices: LIFT_ACTIVITIES.map((a) => choice(data, a)) },
    {
      id: 'cardio',
      title: 'Cardio · points per distance',
      choices: CARDIO_ACTIVITIES.map((a) => choice(data, a)),
    },
    {
      id: 'timed',
      title: 'Mind & body · points at a time',
      choices: TIMED_ACTIVITIES.map((a) => choice(data, a)),
    },
    ...(own.length > 0 ? [{ id: 'own', title: 'Your own', choices: own }] : []),
  ];
}
