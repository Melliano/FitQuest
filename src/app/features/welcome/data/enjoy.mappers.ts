import type { ActivityId, PlanDay, WeekPlan } from '@core/models/quest.models';
import {
  activityInfo,
  isCardioActivity,
  isLiftSession,
  LIFT_ACTIVITIES,
} from '@core/quest/activities';
import type { Weekday } from '@shared/models/iso-date.models';
import type { CheckItem } from '@shared/ui/check-list.models';
import type { EnjoyId } from './welcome.models';

/** Everything to pick from, in the order shown. */
export const ENJOY_CHOICES: readonly { readonly id: EnjoyId; readonly label: string }[] = [
  { id: 'lifting', label: 'Lifting' },
  { id: 'run', label: 'Running' },
  { id: 'walk', label: 'Walking' },
  { id: 'cycle', label: 'Cycling' },
  { id: 'swim', label: 'Swimming' },
  { id: 'yoga', label: 'Yoga' },
  { id: 'pilates', label: 'Pilates' },
  { id: 'stretching', label: 'Stretching' },
];

/** Lift days, when lifting is picked, then the days cardio fills. Sunday stays a rest. */
const LIFT_DAYS: readonly Weekday[] = ['mon', 'wed', 'fri'];
const CARDIO_DAYS_WITH_LIFTS: readonly Weekday[] = ['tue', 'thu', 'sat'];
const CARDIO_DAYS: readonly Weekday[] = ['mon', 'wed', 'fri', 'sat'];
/** Yoga and the like go on these days, on top of whatever else the day has. */
const TIMED_DAYS: readonly Weekday[] = ['tue', 'fri'];

/** The week when nothing is picked: 3 lifts and 3 runs. */
const FALLBACK: readonly EnjoyId[] = ['lifting', 'run'];

function isEnjoyId(id: string): id is EnjoyId {
  return ENJOY_CHOICES.some((c) => c.id === id);
}

export function toEnjoyItems(enjoy: readonly EnjoyId[]): readonly CheckItem[] {
  return ENJOY_CHOICES.map((c) => ({
    id: c.id,
    label: c.label,
    detail: c.id === 'lifting' ? '+60' : pointsNote(c.id),
    checked: enjoy.includes(c.id),
  }));
}

function pointsNote(id: ActivityId): string {
  return isCardioActivity(id)
    ? 'per km'
    : `+60 at ${activityInfo({ activities: [] }, id).targetMinutes} min`;
}

/** The picks with `id` ticked or unticked, in the order they're listed. */
export function toggleEnjoy(enjoy: readonly EnjoyId[], id: string): readonly EnjoyId[] {
  if (!isEnjoyId(id)) {
    return enjoy;
  }
  const next = enjoy.includes(id) ? enjoy.filter((e) => e !== id) : [...enjoy, id];
  return ENJOY_CHOICES.map((c) => c.id).filter((e) => next.includes(e));
}

function fill(
  plan: Record<Weekday, PlanDay>,
  days: readonly Weekday[],
  activities: readonly ActivityId[],
): void {
  if (activities.length === 0) {
    return;
  }
  days.forEach((day, i) => {
    const activity = activities[i % activities.length];
    if (activity !== undefined) {
      plan[day] = [...plan[day], { activity }];
    }
  });
}

/**
 * A week built from what they enjoy: the three lift days on Mon, Wed and Fri, cardio taking turns
 * on the days between, and yoga and the like added on Tuesday and Friday. Sunday is a rest.
 */
export function suggestWeek(picked: readonly EnjoyId[]): WeekPlan {
  const enjoy = picked.length === 0 ? FALLBACK : picked;
  const lifting = enjoy.includes('lifting');
  const cardio = enjoy.filter((e) => e !== 'lifting' && isCardioActivity(e));
  const timed = enjoy.filter((e) => e !== 'lifting' && !isCardioActivity(e));
  const plan: Record<Weekday, PlanDay> = {
    mon: [],
    tue: [],
    wed: [],
    thu: [],
    fri: [],
    sat: [],
    sun: [],
  };
  if (lifting) {
    fill(plan, LIFT_DAYS, LIFT_ACTIVITIES);
  }
  fill(plan, lifting ? CARDIO_DAYS_WITH_LIFTS : CARDIO_DAYS, cardio);
  fill(plan, TIMED_DAYS, timed);
  return plan;
}

/** What tapping a day on the next step moves it through: the lifts and each activity picked. */
export function enjoyLoop(picked: readonly EnjoyId[]): readonly PlanDay[] {
  const enjoy = picked.length === 0 ? FALLBACK : picked;
  const activities = enjoy.flatMap((e): readonly ActivityId[] =>
    e === 'lifting' ? LIFT_ACTIVITIES : [e],
  );
  return [...activities.map((activity): PlanDay => [{ activity }]), []];
}

/** The plan has a lift day, so the lifts step has exercises to pick. */
export function hasLifts(plan: WeekPlan): boolean {
  return Object.values(plan).some((day) => day.some((s) => isLiftSession(s.activity)));
}
