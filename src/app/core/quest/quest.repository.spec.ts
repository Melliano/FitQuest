import { TestBed } from '@angular/core/testing';
import {
  createStorageServiceMock,
  provideStorageServiceMock,
  type StorageServiceMock,
} from '@core/platform/storage.service.mock';
import { aLift, aQuest } from '../../../testing/builders/quest';
import { emptyQuest } from './defaults';
import { QuestRepository } from './quest.repository';
import { STORAGE_VERSION, toStoredQuest } from './quest.schema';

describe('QuestRepository', () => {
  let storage: StorageServiceMock;

  beforeEach(() => {
    storage = createStorageServiceMock();
    TestBed.configureTestingModule({ providers: [provideStorageServiceMock(storage)] });
  });

  it('starts empty, with the default plan and treats, when nothing is saved', async () => {
    expect(await TestBed.inject(QuestRepository).load()).toEqual(emptyQuest());
  });

  it('loads saved data', async () => {
    const data = aQuest({ workouts: [aLift('2026-12-07')] });
    storage.read.mockResolvedValue(JSON.parse(JSON.stringify(toStoredQuest(data))));

    expect(await TestBed.inject(QuestRepository).load()).toEqual(data);
  });

  it('keeps a copy of unreadable data before starting fresh', async () => {
    storage.read.mockResolvedValue({ version: 1, data: 'garbled' });

    const data = await TestBed.inject(QuestRepository).load();

    expect(data).toEqual(emptyQuest());
    expect(storage.write).toHaveBeenCalledWith(expect.stringMatching(/^fitquest-unreadable-/), {
      version: 1,
      data: 'garbled',
    });
  });

  it('saves under one key with a version', async () => {
    const data = aQuest();

    await TestBed.inject(QuestRepository).save(data);

    expect(storage.write).toHaveBeenCalledExactlyOnceWith('fitquest', {
      version: STORAGE_VERSION,
      data,
    });
  });

  it('saves in order, even after a save fails', async () => {
    const repository = TestBed.inject(QuestRepository);
    storage.write.mockRejectedValueOnce(new Error('disk full'));
    const first = aQuest({ treats: [] });
    const second = aQuest();

    const failed = repository.save(first);
    await repository.save(second);

    await expect(failed).rejects.toThrow('disk full');
    expect(storage.write).toHaveBeenLastCalledWith('fitquest', toStoredQuest(second));
  });
});
