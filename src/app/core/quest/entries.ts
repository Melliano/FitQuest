import type { EntryId, QuestData, QuestEntryDraft, Redemption } from '@core/models/quest.models';
import type { IsoDate } from '@shared/models/iso-date.models';
import { assertNever } from '@shared/util/assert-never';

/** The data with one new entry added. Calories and weigh-ins replace that day's earlier value. */
export function applyEntry(
  data: QuestData,
  draft: QuestEntryDraft,
  date: IsoDate,
  id: EntryId,
): QuestData {
  switch (draft.kind) {
    case 'lift':
      return { ...data, workouts: [...data.workouts, { ...draft, id, date }] };
    case 'cardio':
      return { ...data, workouts: [...data.workouts, { ...draft, id, date }] };
    case 'timed':
      return { ...data, workouts: [...data.workouts, { ...draft, id, date }] };
    case 'steps':
      return {
        ...data,
        steps: [...data.steps.filter((s) => s.date !== date), { date, steps: draft.steps }],
      };
    case 'calories':
      return {
        ...data,
        calories: [...data.calories.filter((c) => c.date !== date), { date, kcal: draft.kcal }],
      };
    case 'weigh-in':
      return {
        ...data,
        weighIns: [...data.weighIns.filter((w) => w.date !== date), { date, kg: draft.kg }],
      };
    default:
      return assertNever(draft);
  }
}

export type RedeemResult =
  | { readonly status: 'redeemed'; readonly data: QuestData; readonly redemption: Redemption }
  | { readonly status: 'not-enough-points'; readonly needed: number }
  | { readonly status: 'not-found' };

export function redeemTreat(
  data: QuestData,
  treatId: EntryId,
  balance: number,
  date: IsoDate,
  id: EntryId,
): RedeemResult {
  const treat = data.treats.find((t) => t.id === treatId);
  if (treat === undefined) {
    return { status: 'not-found' };
  }
  if (balance < treat.cost) {
    return { status: 'not-enough-points', needed: treat.cost - balance };
  }
  const redemption: Redemption = { id, treatId, title: treat.title, cost: treat.cost, date };
  return {
    status: 'redeemed',
    redemption,
    data: { ...data, redemptions: [...data.redemptions, redemption] },
  };
}
