import { type ErrorHandler, Injectable, inject } from '@angular/core';
import { toAppError } from './app-error';
import { ToastService } from './toast.service';

/**
 * Last line of defence for errors nothing else caught: logs the original error for debugging and
 * tells the person something went wrong, in the app's voice. Screens should still handle their own
 * errors; this only catches what slipped past them.
 */
@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  private readonly toasts = inject(ToastService);

  handleError(error: unknown): void {
    console.error(error);
    this.toasts.showError(toAppError(error)).catch((toastError: unknown) => {
      // Showing the toast failed too. Log it rather than rethrow, which would loop back here.
      console.error(toastError);
    });
  }
}
