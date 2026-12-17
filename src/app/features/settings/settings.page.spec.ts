import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavController, provideIonicAngular } from '@ionic/angular';
import { createToastServiceMock, provideToastServiceMock } from '@core/error/toast.service.mock';
import {
  createFileShareServiceMock,
  provideFileShareServiceMock,
} from '@core/platform/file-share.service.mock';
import { createQuestStoreMock, provideQuestStoreMock } from '@core/quest/quest.store.mock';
import {
  createFeedbackServiceMock,
  provideFeedbackServiceMock,
} from '@core/feedback/feedback.service.mock';
import {
  createDeviceInfoServiceMock,
  provideDeviceInfoServiceMock,
} from '@core/platform/device-info.service.mock';
import {
  createAlertControllerMock,
  provideAlertControllerMock,
} from '../../../testing/alert-controller.mock';
import { getButton } from '../../../testing/dom';
import {
  createWhatsNewServiceMock,
  provideWhatsNewServiceMock,
} from '@core/whats-new/whats-new.service.mock';
import { aNote } from '../../../testing/builders/whats-new';
import { SettingsPage } from './settings.page';

describe('SettingsPage', () => {
  async function setup() {
    const store = createQuestStoreMock();
    const files = createFileShareServiceMock();
    const toasts = createToastServiceMock();
    const alerts = createAlertControllerMock();
    const feedback = createFeedbackServiceMock();
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        provideQuestStoreMock(store),
        provideToastServiceMock(toasts),
        provideFileShareServiceMock(files),
        provideAlertControllerMock(alerts),
        provideFeedbackServiceMock(feedback),
        provideDeviceInfoServiceMock(createDeviceInfoServiceMock()),
        provideWhatsNewServiceMock(
          createWhatsNewServiceMock([aNote({ id: 1, released: '2026-12-17' })]),
        ),
      ],
    });
    const fixture = TestBed.createComponent(SettingsPage);
    const navigate = vi
      .spyOn(TestBed.inject(NavController), 'navigateRoot')
      .mockResolvedValue(true);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    return { fixture, element, store, files, toasts, alerts, navigate, feedback };
  }

  it('links to GitHub forms for reporting a problem and suggesting an idea', async () => {
    const { element } = await setup();

    const links = [...element.querySelectorAll<HTMLAnchorElement>('a[target="_blank"]')];

    expect(links.map((a) => a.querySelector('.strong')?.textContent)).toEqual([
      'Report a problem',
      'Suggest an idea',
    ]);
    expect(links[0]?.href).toContain('template=bug.yml');
    expect(new URL(links[1]?.href ?? '').searchParams.get('device')).toContain('App: Browser');
  });

  it("links to What's new, with the day of the latest note", async () => {
    const { element } = await setup();

    const link = element.querySelector<HTMLAnchorElement>('a[href="/settings/whats-new"]');

    expect(link?.textContent).toContain("What's new");
    expect(link?.textContent).toContain('Latest: Thu 17 Dec');
  });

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

  /** The switch row's toggle, found by its label. */
  function toggleFor(element: HTMLElement, label: string): HTMLElement {
    const row = [...element.querySelectorAll('app-switch-row')].find((r) =>
      r.textContent.includes(label),
    );
    const toggle = row?.querySelector('ion-toggle');
    if (!(toggle instanceof HTMLElement)) {
      throw new Error(`No switch called ${label}`);
    }
    return toggle;
  }

  it('turns sounds off quietly', async () => {
    const { element, store, feedback } = await setup();

    toggleFor(element, 'Sounds').dispatchEvent(
      new CustomEvent('ionChange', { detail: { checked: false } }),
    );

    expect(store.changeSettings).toHaveBeenCalledExactlyOnceWith({
      feedback: { sounds: false, vibration: true },
    });
    expect(feedback.give).not.toHaveBeenCalled();
  });

  it('plays the chime when sounds are turned back on', async () => {
    const { element, store, feedback } = await setup();
    store.$data.update((d) => ({
      ...d,
      settings: { ...d.settings, feedback: { sounds: false, vibration: true } },
    }));

    toggleFor(element, 'Sounds').dispatchEvent(
      new CustomEvent('ionChange', { detail: { checked: true } }),
    );

    expect(store.changeSettings).toHaveBeenCalledExactlyOnceWith({
      feedback: { sounds: true, vibration: true },
    });
    expect(feedback.give).toHaveBeenCalledExactlyOnceWith('earn');
  });

  it('saves a backup', async () => {
    const { fixture, element, files, toasts } = await setup();

    getButton(element, 'Back up').click();
    await fixture.whenStable();

    expect(files.saveTextFile).toHaveBeenCalledWith('fitquest-backup.json', '{}');
    expect(toasts.show).toHaveBeenCalledWith('Backup saved', 'success');
  });

  it('deletes everything once the person confirms, then opens the welcome screen', async () => {
    const { fixture, element, store, toasts, alerts, navigate } = await setup();
    alerts.answer('destructive');

    getButton(element, 'Start again').click();
    await fixture.whenStable();

    expect(store.startAgain).toHaveBeenCalledOnce();
    expect(toasts.show).toHaveBeenCalledWith('Everything deleted. Fresh start!', 'success');
    expect(navigate).toHaveBeenCalledWith('/welcome');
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
