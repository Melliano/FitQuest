import { TestBed } from '@angular/core/testing';
import {
  createLocalStorageServiceMock,
  provideLocalStorageServiceMock,
  type LocalStorageServiceMock,
} from '@core/platform/local-storage.service.mock';
import { aLift, aQuest } from '../../../testing/builders/quest';
import { emptyQuest } from './defaults';
import { QuestRepository } from './quest.repository';
import { STORAGE_VERSION, toStoredQuest } from './quest.schema';

describe('QuestRepository', () => {
  let storage: LocalStorageServiceMock;

  beforeEach(() => {
    storage = createLocalStorageServiceMock();
    TestBed.configureTestingModule({ providers: [provideLocalStorageServiceMock(storage)] });
  });

  it('starts empty, with the default plan and treats, when nothing is saved', () => {
    expect(TestBed.inject(QuestRepository).load()).toEqual(emptyQuest());
  });

  it('loads saved data', () => {
    const data = aQuest({ workouts: [aLift('2026-12-07')] });
    storage.read.mockReturnValue(JSON.parse(JSON.stringify(toStoredQuest(data))));

    expect(TestBed.inject(QuestRepository).load()).toEqual(data);
  });

  it('keeps a copy of unreadable data before starting fresh', () => {
    storage.read.mockReturnValue({ version: 1, data: 'garbled' });

    const data = TestBed.inject(QuestRepository).load();

    expect(data).toEqual(emptyQuest());
    expect(storage.write).toHaveBeenCalledWith(expect.stringMatching(/^fitquest-unreadable-/), {
      version: 1,
      data: 'garbled',
    });
  });

  it('saves under one key with a version', () => {
    const data = aQuest();

    TestBed.inject(QuestRepository).save(data);

    expect(storage.write).toHaveBeenCalledExactlyOnceWith('fitquest', {
      version: STORAGE_VERSION,
      data,
    });
  });
});
