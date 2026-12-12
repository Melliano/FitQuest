import type { QuestData } from '@core/models/quest.models';
import type { IsoDate } from '@shared/models/iso-date.models';
import { parseStoredQuest, toStoredQuest } from './quest.schema';

/** A backup file: the same versioned shape FitQuest keeps in local storage. */
export interface QuestBackup {
  readonly fileName: string;
  readonly text: string;
}

export function toBackup(data: QuestData, today: IsoDate): QuestBackup {
  return {
    fileName: `fitquest-backup-${today}.json`,
    text: `${JSON.stringify(toStoredQuest(data), null, 2)}\n`,
  };
}

/** Reads a backup file's text back into data, or `undefined` if it isn't a FitQuest backup. */
export function parseBackup(text: string): QuestData | undefined {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return undefined;
  }
  return parseStoredQuest(value);
}
