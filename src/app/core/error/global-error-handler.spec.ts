import { TestBed } from '@angular/core/testing';
import { GlobalErrorHandler } from './global-error-handler';
import { createToastServiceMock, provideToastServiceMock } from './toast.service.mock';

describe('GlobalErrorHandler', () => {
  function setup(toasts = createToastServiceMock()) {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    TestBed.configureTestingModule({
      providers: [GlobalErrorHandler, provideToastServiceMock(toasts)],
    });
    return { handler: TestBed.inject(GlobalErrorHandler), toasts, log };
  }

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('logs the original error', () => {
    const { handler, log } = setup();
    const error = new Error('boom');

    handler.handleError(error);

    expect(log).toHaveBeenCalledWith(error);
  });

  it('shows the mapped error as a toast', () => {
    const { handler, toasts } = setup();
    const error = new Error('boom');

    handler.handleError(error);

    expect(toasts.showError).toHaveBeenCalledWith({ kind: 'unexpected', cause: error });
  });

  it('logs, rather than rethrows, when the toast itself fails', async () => {
    const toasts = createToastServiceMock();
    const toastError = new Error('no overlay');
    toasts.showError.mockRejectedValue(toastError);
    const { handler, log } = setup(toasts);

    handler.handleError(new Error('boom'));
    // Settle the rejected toast; the handler's own catch runs first because it was attached first.
    await expect(toasts.showError.mock.results[0]?.value).rejects.toBe(toastError);

    expect(log).toHaveBeenCalledWith(toastError);
  });
});
