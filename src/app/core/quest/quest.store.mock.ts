import { computed, signal, type Provider } from '@angular/core';
import type { QuestData } from '@core/models/quest.models';
import { emptyQuest } from './defaults';
import { pointsSummary } from './totals';
import { QuestStore } from './quest.store';

export function createQuestStoreMock(data: QuestData = emptyQuest(), today = '2026-12-12') {
  const $data = signal(data);
  const $today = signal(today as QuestData['calories'][number]['date']);
  return {
    $data,
    $today,
    $summary: computed(() => pointsSummary($data(), $today())),
    load: vi.fn<QuestStore['load']>().mockResolvedValue(undefined),
    preview: vi.fn<QuestStore['preview']>().mockReturnValue({ lines: [], total: 0 }),
    log: vi.fn<QuestStore['log']>().mockReturnValue({ lines: [], total: 0 }),
    saveLiftProgress: vi.fn<QuestStore['saveLiftProgress']>(),
    clearLiftProgress: vi.fn<QuestStore['clearLiftProgress']>(),
    wouldOverspend: vi.fn<QuestStore['wouldOverspend']>().mockReturnValue(false),
    redeem: vi.fn<QuestStore['redeem']>().mockReturnValue({ status: 'not-found' }),
    addTreat: vi.fn<QuestStore['addTreat']>(),
    updateTreat: vi.fn<QuestStore['updateTreat']>(),
    removeTreat: vi.fn<QuestStore['removeTreat']>(),
    restoreTreat: vi.fn<QuestStore['restoreTreat']>(),
    changePlan: vi.fn<QuestStore['changePlan']>(),
    setRunWeek: vi.fn<QuestStore['setRunWeek']>(),
    toggleRest: vi.fn<QuestStore['toggleRest']>(),
    untickMission: vi.fn<QuestStore['untickMission']>(),
    restoreUnticked: vi.fn<QuestStore['restoreUnticked']>(),
    addActivity: vi.fn<QuestStore['addActivity']>(),
    addExercise: vi.fn<QuestStore['addExercise']>(),
    updateExercise: vi.fn<QuestStore['updateExercise']>(),
    archiveExercise: vi.fn<QuestStore['archiveExercise']>(),
    changeSettings: vi.fn<QuestStore['changeSettings']>(),
    exportBackup: vi
      .fn<QuestStore['exportBackup']>()
      .mockReturnValue({ fileName: 'fitquest-backup.json', text: '{}' }),
    importBackup: vi.fn<QuestStore['importBackup']>().mockReturnValue('imported'),
    startAgain: vi.fn<QuestStore['startAgain']>(),
    setUp: vi.fn<QuestStore['setUp']>(),
  } satisfies Partial<QuestStore>;
}

export type QuestStoreMock = ReturnType<typeof createQuestStoreMock>;

export function provideQuestStoreMock(mock = createQuestStoreMock()): Provider {
  return { provide: QuestStore, useValue: mock };
}
