import { TestBed } from '@angular/core/testing';
import { SwUpdate, type VersionEvent } from '@angular/service-worker';
import { Subject } from 'rxjs';
import { AppUpdateService, RELOAD_PAGE } from './app-update.service';

function createSwUpdateMock(isEnabled = true) {
  return {
    isEnabled,
    versionUpdates: new Subject<VersionEvent>(),
    checkForUpdate: vi.fn<SwUpdate['checkForUpdate']>().mockResolvedValue(false),
    activateUpdate: vi.fn<SwUpdate['activateUpdate']>().mockResolvedValue(true),
  } satisfies Partial<SwUpdate>;
}

const versionReady: VersionEvent = {
  type: 'VERSION_READY',
  currentVersion: { hash: 'old' },
  latestVersion: { hash: 'new' },
};

describe('AppUpdateService', () => {
  let sw: ReturnType<typeof createSwUpdateMock>;
  let reload: ReturnType<typeof vi.fn<() => void>>;

  function setup(isEnabled = true): AppUpdateService {
    sw = createSwUpdateMock(isEnabled);
    reload = vi.fn<() => void>();
    TestBed.configureTestingModule({
      providers: [
        { provide: SwUpdate, useValue: sw },
        { provide: RELOAD_PAGE, useValue: reload },
      ],
    });
    return TestBed.inject(AppUpdateService);
  }

  function comeBackToFront(): void {
    document.dispatchEvent(new Event('visibilitychange'));
  }

  it('reloads into a new version found when checking', async () => {
    const service = setup();
    sw.checkForUpdate.mockResolvedValue(true);

    await expect(service.updateNow()).resolves.toBe(true);

    expect(sw.activateUpdate).toHaveBeenCalled();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('reloads into a version the service worker already downloaded, without checking', async () => {
    const service = setup();
    sw.versionUpdates.next(versionReady);

    await expect(service.updateNow()).resolves.toBe(true);

    expect(sw.checkForUpdate).not.toHaveBeenCalled();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('stays put when there is no new version', async () => {
    const service = setup();

    await expect(service.updateNow()).resolves.toBe(false);

    expect(sw.activateUpdate).not.toHaveBeenCalled();
    expect(reload).not.toHaveBeenCalled();
  });

  it('stays put when the check fails, such as offline', async () => {
    const service = setup();
    sw.checkForUpdate.mockRejectedValue(new Error('offline'));

    await expect(service.updateNow()).resolves.toBe(false);

    expect(reload).not.toHaveBeenCalled();
  });

  it('checks each time the app comes back to the front', async () => {
    const service = setup();
    service.watch();
    sw.checkForUpdate.mockResolvedValue(true);

    comeBackToFront();
    await vi.waitFor(() => {
      expect(reload).toHaveBeenCalledTimes(1);
    });
  });

  it('does nothing without a service worker', () => {
    const service = setup(false);
    service.watch();

    comeBackToFront();

    expect(sw.checkForUpdate).not.toHaveBeenCalled();
  });
});
