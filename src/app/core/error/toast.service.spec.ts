import { TestBed } from '@angular/core/testing';
import { ToastController } from '@ionic/angular';
import { alertCircleOutline, checkmarkCircleOutline, warningOutline } from 'ionicons/icons';
import { ToastService } from './toast.service';

function createToastControllerMock() {
  const toast = { present: vi.fn<() => Promise<void>>().mockResolvedValue(undefined) };
  const controller = {
    create: vi
      .fn<ToastController['create']>()
      .mockResolvedValue(toast as unknown as HTMLIonToastElement),
  } satisfies Partial<ToastController>;
  return { controller, toast };
}

describe('ToastService', () => {
  function setup() {
    const mock = createToastControllerMock();
    TestBed.configureTestingModule({
      providers: [{ provide: ToastController, useValue: mock.controller }],
    });
    return { service: TestBed.inject(ToastService), ...mock };
  }

  describe('show', () => {
    it.each([
      { tone: 'success', icon: checkmarkCircleOutline },
      { tone: 'warning', icon: warningOutline },
      { tone: 'danger', icon: alertCircleOutline },
    ] as const)('shows a $tone toast with its icon', async ({ tone, icon }) => {
      const { service, controller } = setup();

      await service.show('Outfit saved.', tone);

      expect(controller.create).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Outfit saved.', color: tone, icon }),
      );
    });

    it('presents the toast it created', async () => {
      const { service, toast } = setup();

      await service.show('Outfit saved.', 'success');

      expect(toast.present).toHaveBeenCalledOnce();
    });
  });

  describe('showError', () => {
    it('shows the error’s message as a danger toast', async () => {
      const { service, controller } = setup();

      await service.showError({ kind: 'offline' });

      expect(controller.create).toHaveBeenCalledWith(
        expect.objectContaining({
          message: "You're offline. We'll try again when you're back online.",
          color: 'danger',
        }),
      );
    });
  });
});
