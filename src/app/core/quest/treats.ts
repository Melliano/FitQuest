import type { EntryId, QuestData, Treat } from '@core/models/quest.models';

/** What the person can change on a treat. */
export interface TreatDraft {
  readonly title: string;
  readonly cost: number;
}

/**
 * The data with a treat's name or cost changed. Cash-ins keep the title and cost they had, so
 * past spending (and the balance) never moves.
 */
export function updateTreat(data: QuestData, id: EntryId, draft: TreatDraft): QuestData {
  return {
    ...data,
    treats: data.treats.map((t) => (t.id === id ? { ...t, ...draft } : t)),
  };
}

export function removeTreat(data: QuestData, id: EntryId): QuestData {
  return { ...data, treats: data.treats.filter((t) => t.id !== id) };
}

/** Puts back a treat that was just deleted (Undo). Does nothing if it's already there. */
export function restoreTreat(data: QuestData, treat: Treat): QuestData {
  if (data.treats.some((t) => t.id === treat.id)) {
    return data;
  }
  return { ...data, treats: [...data.treats, treat] };
}
