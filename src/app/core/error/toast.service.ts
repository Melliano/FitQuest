import { Injectable, inject } from '@angular/core';
import { ToastController } from '@ionic/angular';
import { alertCircleOutline, checkmarkCircleOutline, warningOutline } from 'ionicons/icons';
import { assertNever } from '@shared/util/assert-never';
import { type AppError, appErrorMessage } from './app-error';

/** The status a toast reports. Status colours always come with an icon and words (§6.5a). */
export type ToastTone = 'success' | 'warning' | 'danger';

const durationMs = 3000;
/** Long enough to read the message and reach the button. */
const undoDurationMs = 5000;

/** Shows short status messages. Containers and core services use it, never presentational UI (§9). */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly toasts = inject(ToastController);

  async show(message: string, tone: ToastTone): Promise<void> {
    const toast = await this.toasts.create({
      message,
      color: tone,
      icon: iconFor(tone),
      duration: durationMs,
      position: 'bottom',
      swipeGesture: 'vertical',
    });
    await toast.present();
  }

  /**
   * A short "done" message with an Undo button, for things that are easy to do by mistake (deleting
   * a treat, moving a plan day). Resolves `'undo'` if the button was pressed.
   */
  async showUndo(message: string): Promise<'undo' | 'dismissed'> {
    const toast = await this.toasts.create({
      message,
      color: 'dark',
      duration: undoDurationMs,
      position: 'bottom',
      swipeGesture: 'vertical',
      buttons: [{ text: 'Undo', role: 'undo' }],
    });
    await toast.present();
    const { role } = await toast.onDidDismiss();
    return role === 'undo' ? 'undo' : 'dismissed';
  }

  /** Shows an error in the app's voice; the raw cause is never shown. */
  async showError(error: AppError): Promise<void> {
    await this.show(appErrorMessage(error), 'danger');
  }
}

// Each ionicons export is the icon's SVG, so passing it straight to the toast needs no addIcons()
// registration (docs/architecture.md §5).
function iconFor(tone: ToastTone): string {
  switch (tone) {
    case 'success':
      return checkmarkCircleOutline;
    case 'warning':
      return warningOutline;
    case 'danger':
      return alertCircleOutline;
    default:
      return assertNever(tone);
  }
}
