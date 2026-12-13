import type { PointsPreview } from '@core/models/points.models';
import type { LiftSession, LiftSet, QuestEntryDraft } from '@core/models/quest.models';
import { assertNever } from '@shared/util/assert-never';
import { formatPoints, parseDuration } from '@shared/util/format';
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
 * the sets ticked on its exercise cards, which may be none.
 */
export function toDraft(
  form: LogFormValue,
  sets: readonly LiftSet[] = [],
): QuestEntryDraft | undefined {
  const { option } = form;
  switch (option) {
    case 'run':
    case 'walk':
    case 'cycle': {
      const seconds = parseDuration(form.time);
      return isPositive(form.distanceKm) && seconds !== undefined && seconds > 0
        ? {
            kind: 'cardio',
            activity: option,
            distanceKm: Math.round(form.distanceKm * 100) / 100,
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
      return isPositive(form.kg)
        ? { kind: 'weigh-in', kg: Math.round(form.kg * 10) / 10 }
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
