import { TestBed } from '@angular/core/testing';
import {
  createStorageServiceMock,
  provideStorageServiceMock,
} from '@core/platform/storage.service.mock';
import { aNote } from '../../../testing/builders/whats-new';
import { WHATS_NEW_NOTES, WhatsNewService } from './whats-new.service';

describe('WhatsNewService', () => {
  const notes = [aNote({ id: 3 }), aNote({ id: 2 }), aNote({ id: 1 })];

  function setup(stored: unknown) {
    const storage = createStorageServiceMock();
    storage.read.mockResolvedValue(stored);
    TestBed.configureTestingModule({
      providers: [
        provideStorageServiceMock(storage),
        { provide: WHATS_NEW_NOTES, useValue: notes },
      ],
    });
    return { service: TestBed.inject(WhatsNewService), storage };
  }

  it('shows nothing before it has loaded', () => {
    const { service } = setup(undefined);

    expect(service.$unseen()).toEqual([]);
  });

  it('shows the notes newer than the last one seen', async () => {
    const { service, storage } = setup({ seenUpTo: 1 });

    await service.load();

    expect(storage.read).toHaveBeenCalledWith('fitquest-whats-new');
    expect(service.$unseen().map((n) => n.id)).toEqual([3, 2]);
  });

  it('shows every note on a phone that never saved one', async () => {
    const { service } = setup(undefined);

    await service.load();

    expect(service.$unseen().map((n) => n.id)).toEqual([3, 2, 1]);
  });

  it('treats an unreadable value as nothing seen', async () => {
    const { service } = setup({ seenUpTo: 'lots' });

    await service.load();

    expect(service.$unseen()).toHaveLength(3);
  });

  it('remembers every note as seen', async () => {
    const { service, storage } = setup({ seenUpTo: 1 });
    await service.load();

    await service.markAllSeen();

    expect(service.$unseen()).toEqual([]);
    expect(storage.write).toHaveBeenCalledExactlyOnceWith('fitquest-whats-new', { seenUpTo: 3 });
  });

  it('lists every note, seen or not', async () => {
    const { service } = setup({ seenUpTo: 3 });
    await service.load();

    expect(service.$all().map((n) => n.id)).toEqual([3, 2, 1]);
  });
});
