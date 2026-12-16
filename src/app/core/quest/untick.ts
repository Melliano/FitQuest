import type { CalorieDay, QuestData, StepDay, WeighIn, Workout } from '@core/models/quest.models';
import type { IsoDate } from '@shared/models/iso-date.models';
import { assertNever } from '@shared/util/assert-never';
import { plannedSessionOn } from './rules';

/** The missions on Today that a tap can untick. The rest day has its own toggle. */
export type UntickableMission = 'session' | 'log-calories' | 'weigh-in';

export function isUntickable(missionId: string): missionId is UntickableMission {
  return missionId === 'session' || missionId === 'log-calories' || missionId === 'weigh-in';
}

/** What an untick took away, so Undo can put exactly that back. */
export interface Unticked {
  readonly workouts: readonly Workout[];
  readonly calories: readonly CalorieDay[];
  readonly weighIns: readonly WeighIn[];
  readonly steps: readonly StepDay[];
}

/**
 * Unticks a mission by taking away what was logged for it that day: the planned run or lifting
 * session, the day's calories (which unticks "stay within" too) or the weigh-in. Points follow,
 * since they're worked out from what's logged.
 */
export function untickMission(
  data: QuestData,
  mission: UntickableMission,
  day: IsoDate,
): { readonly data: QuestData; readonly removed: Unticked } {
  const removed = removedBy(data, mission, day);
  return {
    data: {
      ...data,
      workouts: data.workouts.filter((w) => !removed.workouts.includes(w)),
      calories: data.calories.filter((c) => !removed.calories.includes(c)),
      weighIns: data.weighIns.filter((w) => !removed.weighIns.includes(w)),
      steps: data.steps.filter((s) => !removed.steps.includes(s)),
    },
    removed,
  };
}

/** Undo: puts back what an untick took away. */
export function restoreUnticked(data: QuestData, removed: Unticked): QuestData {
  const days = (entries: readonly { date: IsoDate }[]): readonly IsoDate[] =>
    entries.map((e) => e.date);
  return {
    ...data,
    workouts: [...data.workouts, ...removed.workouts],
    calories: [
      ...data.calories.filter((c) => !days(removed.calories).includes(c.date)),
      ...removed.calories,
    ],
    weighIns: [
      ...data.weighIns.filter((w) => !days(removed.weighIns).includes(w.date)),
      ...removed.weighIns,
    ],
    steps: [...data.steps.filter((s) => !days(removed.steps).includes(s.date)), ...removed.steps],
  };
}

export function isEmptyUntick(removed: Unticked): boolean {
  return (
    removed.workouts.length === 0 &&
    removed.calories.length === 0 &&
    removed.weighIns.length === 0 &&
    removed.steps.length === 0
  );
}

function removedBy(data: QuestData, mission: UntickableMission, day: IsoDate): Unticked {
  const none: Unticked = { workouts: [], calories: [], weighIns: [], steps: [] };
  switch (mission) {
    case 'session':
      return { ...none, workouts: data.workouts.filter((w) => countsForSession(data, w, day)) };
    case 'log-calories':
      return { ...none, calories: data.calories.filter((c) => c.date === day) };
    case 'weigh-in':
      return { ...none, weighIns: data.weighIns.filter((w) => w.date === day) };
    default:
      return assertNever(mission);
  }
}

/** A workout that ticks the day's planned session: a run on a run day, a lift on a lift day. */
function countsForSession(data: QuestData, workout: Workout, day: IsoDate): boolean {
  if (workout.date !== day) {
    return false;
  }
  const planned = plannedSessionOn(data, day);
  if (planned === 'rest') {
    return false;
  }
  return planned === 'run'
    ? workout.kind === 'cardio' && workout.activity === 'run'
    : workout.kind === 'lift';
}
