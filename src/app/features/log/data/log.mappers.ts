import type { PointsPreview } from '@core/models/points.models';
import type {
  LiftSession,
  LiftSet,
  QuestEntryDraft,
  UnitSettings,
} from '@core/models/quest.models';
import { assertNever } from '@shared/util/assert-never';
import { formatPoints, parseDuration } from '@shared/util/format';
import { bodyWeightFromInput, distanceFromUnit } from '@shared/util/units';
import type { LogFields, LogFormValue, LogOption, PointsPreviewVm } from './log.models';

export function fieldsFor(option: LogOption): LogFields {
  switch (option) {
    case 'run':
    case 'walk':
    case 'cycle':
      return 'cardio';
    case 'chest-triceps':
    case 'back-biceps':
    case 'shoulders-legs':
      return 'lift';
    case 'calories':
      return 'calories';
    case 'weigh-in':
      return 'weigh-in';
    default:
      return assertNever(option);
  }
}

/** The plan day an option logs, if it's a lift. */
export function liftSessionOf(option: LogOption): LiftSession | undefined {
  switch (option) {
    case 'chest-triceps':
    case 'back-biceps':
    case 'shoulders-legs':
      return option;
    case 'run':
    case 'walk':
    case 'cycle':
    case 'calories':
    case 'weigh-in':
      return undefined;
    default:
      return assertNever(option);
  }
}

function isPositive(value: number | null): value is number {
  return value !== null && Number.isFinite(value) && value > 0;
}

/**
 * The entry the form describes, or undefined while it's incomplete or not valid. A lift carries
 * the sets ticked on its exercise cards, which may be none. Distances and weights are typed in the
 * units chosen in Settings and saved in km and kg.
 */
export function toDraft(
  form: LogFormValue,
  units: UnitSettings,
  sets: readonly LiftSet[] = [],
): QuestEntryDraft | undefined {
  const { option } = form;
  switch (option) {
    case 'run':
    case 'walk':
    case 'cycle': {
      const seconds = parseDuration(form.time);
      return isPositive(form.distance) && seconds !== undefined && seconds > 0
        ? {
            kind: 'cardio',
            activity: option,
            distanceKm: distanceFromUnit(form.distance, units.distance),
            durationSeconds: seconds,
            effort: form.effort,
          }
        : undefined;
    }
    case 'chest-triceps':
    case 'back-biceps':
    case 'shoulders-legs':
      return { kind: 'lift', session: option, effort: form.effort, sets };
    case 'calories':
      return isPositive(form.kcal) ? { kind: 'calories', kcal: Math.round(form.kcal) } : undefined;
    case 'weigh-in':
      return isPositive(form.weight)
        ? { kind: 'weigh-in', kg: bodyWeightFromInput(form.weight, units.bodyWeight) }
        : undefined;
    default:
      return assertNever(option);
  }
}

export function toPointsPreviewVm(preview: PointsPreview): PointsPreviewVm {
  return {
    lines: preview.lines.map((line) => ({
      id: line.id,
      label: line.label,
      points: formatPoints(line.points),
      isMilestone: line.isMilestone,
    })),
    total: `${formatPoints(preview.total)} pts`,
  };
}
