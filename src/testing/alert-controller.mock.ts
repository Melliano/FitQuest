import type { Provider } from '@angular/core';
import { AlertController } from '@ionic/angular';

/**
 * A typed AlertController mock (docs/testing.md §1). `answer(role)` sets which button the
 * person taps, for example 'destructive' or 'cancel'.
 */
export function createAlertControllerMock() {
  let role = 'cancel';
  const alert = {
    present: vi.fn<HTMLIonAlertElement['present']>().mockResolvedValue(undefined),
    // onDidDismiss is generic in Ionic, so it's typed by the part the pages read.
    onDidDismiss: vi
      .fn<() => Promise<{ role: string }>>()
      .mockImplementation(() => Promise.resolve({ role })),
  } satisfies Partial<Record<keyof HTMLIonAlertElement, unknown>>;
  return {
    create: vi.fn<(options: unknown) => Promise<typeof alert>>().mockResolvedValue(alert),
    answer(next: string): void {
      role = next;
    },
  };
}

export type AlertControllerMock = ReturnType<typeof createAlertControllerMock>;

export function provideAlertControllerMock(mock = createAlertControllerMock()): Provider {
  return { provide: AlertController, useValue: mock };
}
