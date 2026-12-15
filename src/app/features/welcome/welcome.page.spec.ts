import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NavController, provideIonicAngular } from '@ionic/angular';
import { createToastServiceMock, provideToastServiceMock } from '@core/error/toast.service.mock';
import {
  createFileShareServiceMock,
  provideFileShareServiceMock,
} from '@core/platform/file-share.service.mock';
import { emptyQuest } from '@core/quest/defaults';
import { createQuestStoreMock, provideQuestStoreMock } from '@core/quest/quest.store.mock';
import { aQuest, weighIn } from '../../../testing/builders/quest';
import { getButton, typeInto } from '../../../testing/dom';
import {
  createOnboardingStoreMock,
  provideOnboardingStoreMock,
} from './data/onboarding.store.mock';
import { WelcomePage } from './welcome.page';

describe('WelcomePage', () => {
  async function setup() {
    const onboarding = createOnboardingStoreMock();
    const store = createQuestStoreMock();
    const files = createFileShareServiceMock();
    const toasts = createToastServiceMock();
    TestBed.configureTestingModule({
      providers: [
        provideIonicAngular(),
        provideRouter([]),
        provideOnboardingStoreMock(onboarding),
        provideQuestStoreMock(store),
        provideFileShareServiceMock(files),
        provideToastServiceMock(toasts),
      ],
    });
    const fixture = TestBed.createComponent(WelcomePage);
    const navigate = vi
      .spyOn(TestBed.inject(NavController), 'navigateForward')
      .mockResolvedValue(true);
    const navigateRoot = vi
      .spyOn(TestBed.inject(NavController), 'navigateRoot')
      .mockResolvedValue(true);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    return { fixture, element, onboarding, navigate, navigateRoot, store, files, toasts };
  }

  function pickBackup(element: HTMLElement): void {
    const input = element.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) {
      throw new Error('No file input');
    }
    const file = new File(['{}'], 'fitquest-backup.json');
    Object.defineProperty(input, 'files', { value: { item: () => file } });
    input.dispatchEvent(new Event('change'));
  }

  it('waits for both weights before going on', async () => {
    const { fixture, element, onboarding } = await setup();

    typeInto(element, '92.4');
    await fixture.whenStable();
    getButton(element, 'Next').click();
    await fixture.whenStable();

    expect(onboarding.update).not.toHaveBeenCalled();
  });

  it('keeps both weights in kg and goes on to the pace', async () => {
    const { fixture, element, onboarding, navigate } = await setup();

    typeInto(element, '92.4', '85');
    await fixture.whenStable();
    getButton(element, 'Next').click();
    await fixture.whenStable();

    expect(onboarding.update).toHaveBeenCalledExactlyOnceWith({
      weights: { currentKg: 92.4, goalKg: 85 },
    });
    expect(navigate).toHaveBeenCalledWith('/welcome/pace');
  });

  it('switches the unit weights are typed in', async () => {
    const { element, onboarding } = await setup();

    getButton(element, 'lb').click();

    expect(onboarding.update).toHaveBeenCalledExactlyOnceWith({ bodyWeightUnit: 'lb' });
  });

  it('restores a backup and skips the steps', async () => {
    const { fixture, element, store, files, toasts, navigateRoot } = await setup();
    files.readTextFile.mockResolvedValue('backup');
    store.importBackup.mockImplementation(() => {
      store.$data.set(aQuest({ weighIns: [weighIn('2026-12-01', 90)] }));
      return 'imported';
    });

    pickBackup(element);
    await fixture.whenStable();

    expect(store.importBackup).toHaveBeenCalledExactlyOnceWith('backup');
    expect(navigateRoot).toHaveBeenCalledExactlyOnceWith('/today');
    expect(toasts.show).toHaveBeenCalledWith('Backup restored', 'success');
  });

  it('stays on the step when the file is not a backup', async () => {
    const { fixture, element, store, toasts, navigateRoot } = await setup();
    store.importBackup.mockReturnValue('unreadable');

    pickBackup(element);
    await fixture.whenStable();

    expect(navigateRoot).not.toHaveBeenCalled();
    expect(toasts.show).toHaveBeenCalledWith("That file isn't a FitQuest backup.", 'warning');
  });

  it("asks for today's weight when the backup has no weigh-ins", async () => {
    const { fixture, element, store, toasts, navigateRoot } = await setup();
    store.importBackup.mockImplementation(() => {
      store.$data.set(emptyQuest());
      return 'imported';
    });

    pickBackup(element);
    await fixture.whenStable();

    expect(navigateRoot).not.toHaveBeenCalled();
    expect(toasts.show).toHaveBeenCalledWith(
      "Backup restored. Add today's weight to finish.",
      'success',
    );
  });
});
