import type { Provider } from '@angular/core';
import { QuestRepository } from './quest.repository';
import { emptyQuest } from './defaults';

export function createQuestRepositoryMock() {
  return {
    load: vi.fn<QuestRepository['load']>().mockResolvedValue(emptyQuest()),
    save: vi.fn<QuestRepository['save']>().mockResolvedValue(undefined),
  } satisfies Partial<QuestRepository>;
}

export type QuestRepositoryMock = ReturnType<typeof createQuestRepositoryMock>;

export function provideQuestRepositoryMock(mock = createQuestRepositoryMock()): Provider {
  return { provide: QuestRepository, useValue: mock };
}
