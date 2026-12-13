import type { EntryId, QuestData, QuestSettings, Treat } from '@core/models/quest.models';

/** The plan, goal and weights from the design. Changeable in settings later. */
export const DEFAULT_SETTINGS: QuestSettings = {
  calorieGoal: 1750,
  startWeightKg: 88,
  goalWeightKg: 80,
  plan: {
    mon: 'chest-triceps',
    tue: 'run',
    wed: 'back-biceps',
    thu: 'run',
    fri: 'shoulders-legs',
    sat: 'run',
    sun: 'rest',
  },
  pastPlans: [],
};

function treat(id: string, title: string, cost: number): Treat {
  return { id: toEntryId(id), title, cost };
}

function isEntryId(value: string): value is EntryId {
  return value.length > 0;
}

/** Ids are opaque, non-empty strings; this is the one place they're made (§7.2 branded ids). */
export function toEntryId(value: string): EntryId {
  if (!isEntryId(value)) {
    throw new Error('An id cannot be empty.');
  }
  return value;
}

export const DEFAULT_TREATS: readonly Treat[] = [
  treat('treat-lie-in', 'Lie-in Sunday', 800),
  treat('treat-takeaway', 'Takeaway night', 2500),
  treat('treat-cinema', 'Cinema night', 3000),
  treat('treat-trainers', 'New running trainers', 8000),
  treat('treat-spa', 'Spa day', 12000),
];

export function emptyQuest(): QuestData {
  return {
    settings: DEFAULT_SETTINGS,
    workouts: [],
    calories: [],
    weighIns: [],
    treats: DEFAULT_TREATS,
    redemptions: [],
  };
}
