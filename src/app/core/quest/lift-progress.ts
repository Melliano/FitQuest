import type { LiftInProgress, LiftSession, QuestData } from '@core/models/quest.models';
import type { IsoDate } from '@shared/models/iso-date.models';
import { canLogOn } from './backfill';

/** The lift day being logged on `day`, if one was started and not completed. */
export function liftProgressOn(
  data: QuestData,
  day: IsoDate,
  session?: LiftSession,
): LiftInProgress | undefined {
  return data.liftsInProgress.find(
    (p) => p.date === day && (session === undefined || p.session === session),
  );
}

/**
 * Keeps `progress` as its day's lift in progress, in place of any other that day. Ones too old to
 * be completed any more (over a week back) are dropped.
 */
export function keepLiftProgress(
  data: QuestData,
  progress: LiftInProgress,
  today: IsoDate,
): QuestData {
  const others = data.liftsInProgress.filter(
    (p) => p.date !== progress.date && canLogOn(p.date, today),
  );
  return { ...data, liftsInProgress: [...others, progress] };
}

/** Forgets the lift in progress on `day`: it was completed, or set aside. */
export function dropLiftProgress(data: QuestData, day: IsoDate): QuestData {
  return { ...data, liftsInProgress: data.liftsInProgress.filter((p) => p.date !== day) };
}

/** "In progress · 5 of 12 sets ticked", or just "In progress" before any set is ticked. */
export function liftProgressDetail(progress: LiftInProgress): string {
  const sets = progress.exercises.flatMap((e) => e.sets);
  const ticked = sets.filter((s) => s.isDone).length;
  return ticked > 0 ? `In progress · ${ticked} of ${sets.length} sets ticked` : 'In progress';
}
