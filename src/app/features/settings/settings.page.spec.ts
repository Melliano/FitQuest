import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideIonicAngular } from '@ionic/angular';
import { createToastServiceMock, provideToastServiceMock } from '@core/error/toast.service.mock';
import {
  createFileShareServiceMock,
  provideFileShareServiceMock,
} from '@core/platform/file-share.service.mock';
import { createQuestStoreMock, provideQuestStoreMock } from '@core/quest/quest.store.mock';
import {
  createAlertControllerMock,
  provideAlertControllerMock,
} from '../../../testing/alert-controller.mock';
import { getButton } from '../../../testing/dom';
import { SettingsPage } from './settings.page';

describe('SettingsPage', () => {
  async function setup() {
    const store = createQuestStoreMock();
    const files = createFileShareServiceMock();
    const toasts = createToastServiceMock();
    const alerts = createAlertControllerMock();
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        provideQuestStoreMock(store),
        provideToastServiceMock(toasts),
        provideFileShareServiceMock(files),
        provideAlertControllerMock(alerts),
      ],
    });
    const fixture = TestBed.createComponent(SettingsPage);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, store, files, toasts, alerts };
  }

  it('switches lifts to pounds', async () => {
    const { element, store } = await setup();

    getButton(element, 'miles').click();

    expect(store.changeSettings).toHaveBeenCalledExactlyOnceWith({
      units: { bodyWeight: 'kg', lifts: 'kg', distance: 'mi' },
    });
  });

  it('switches to dark mode', async () => {
    const { element, store } = await setup();

    getButton(element, 'Dark').click();

    expect(store.changeSettings).toHaveBeenCalledExactlyOnceWith({ theme: 'dark' });
  });

  it('saves a backup', async () => {
    const { fixture, element, files, toasts } = await setup();

    getButton(element, 'Back up').click();
    await fixture.whenStable();

    expect(files.saveTextFile).toHaveBeenCalledWith('fitquest-backup.json', '{}');
    expect(toasts.show).toHaveBeenCalledWith('Backup saved', 'success');
  });

  it('deletes everything once the person confirms', async () => {
    const { fixture, element, store, toasts, alerts } = await setup();
    alerts.answer('destructive');

    getButton(element, 'Start again').click();
    await fixture.whenStable();

    expect(store.startAgain).toHaveBeenCalledOnce();
    expect(toasts.show).toHaveBeenCalledWith('Everything deleted. Fresh start!', 'success');
  });

  it('keeps everything when the person cancels', async () => {
    const { fixture, element, store, alerts } = await setup();
    alerts.answer('cancel');

    getButton(element, 'Start again').click();
    await fixture.whenStable();

    expect(alerts.create).toHaveBeenCalledOnce();
    expect(store.startAgain).not.toHaveBeenCalled();
  });
});
