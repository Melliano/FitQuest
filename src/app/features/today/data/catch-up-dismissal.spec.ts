import { TestBed } from '@angular/core/testing';
import {
  createStorageServiceMock,
  provideStorageServiceMock,
} from '@core/platform/storage.service.mock';
import { day } from '../../../../testing/builders/quest';
import { CatchUpDismissal } from './catch-up-dismissal';

describe('CatchUpDismissal', () => {
  async function setup(saved: unknown) {
    const storage = createStorageServiceMock();
    storage.read.mockResolvedValue(saved);
    TestBed.configureTestingModule({ providers: [provideStorageServiceMock(storage)] });
    const dismissal = TestBed.inject(CatchUpDismissal);
    await Promise.resolve();
    await Promise.resolve();
    return { dismissal, storage };
  }

  it('remembers the day the card was swiped away', async () => {
    const { dismissal, storage } = await setup(undefined);

    dismissal.dismiss(day('2026-12-16'));

    expect(dismissal.$dismissedOn()).toBe('2026-12-16');
    expect(storage.write).toHaveBeenCalledExactlyOnceWith('fitquest-catch-up-dismissed', {
      day: '2026-12-16',
    });
  });

  it('reads it back after a restart, ignoring anything unreadable', async () => {
    expect((await setup({ day: '2026-12-16' })).dismissal.$dismissedOn()).toBe('2026-12-16');
    TestBed.resetTestingModule();
    expect((await setup({ day: 'soon' })).dismissal.$dismissedOn()).toBe(undefined);
  });
});
