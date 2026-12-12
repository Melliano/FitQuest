import { HttpErrorResponse } from '@angular/common/http';
import { type AppError, appErrorMessage, isAppError, toAppError } from './app-error';

function anHttpError(status: number, error: unknown = null): HttpErrorResponse {
  return new HttpErrorResponse({ status, error, url: '/api/forecast' });
}

describe('toAppError', () => {
  describe('with an HTTP error', () => {
    it('maps a failed connection (status 0) to offline', () => {
      expect(toAppError(anHttpError(0))).toEqual({ kind: 'offline' });
    });

    it('maps 404 to not-found', () => {
      expect(toAppError(anHttpError(404))).toEqual({ kind: 'not-found' });
    });

    it.each([400, 422])('maps %i to validation with the first message per field', (status) => {
      const body = {
        title: 'One or more validation errors occurred.',
        errors: { Name: ['Give the garment a name.', 'Too long.'], Warmth: ['Pick a warmth.'] },
      };

      expect(toAppError(anHttpError(status, body))).toEqual({
        kind: 'validation',
        fields: { Name: 'Give the garment a name.', Warmth: 'Pick a warmth.' },
      });
    });

    it('keeps a field whose message is a single string', () => {
      const body = { errors: { Name: 'Give the garment a name.' } };

      expect(toAppError(anHttpError(400, body))).toEqual({
        kind: 'validation',
        fields: { Name: 'Give the garment a name.' },
      });
    });

    it('skips fields without a text message', () => {
      const body = { errors: { Name: [], Warmth: [3] } };

      expect(toAppError(anHttpError(400, body))).toEqual({ kind: 'validation', fields: {} });
    });

    it.each([null, 'Bad request', { errors: null }, { detail: 'Nope' }])(
      'maps a validation status with a body of %j to validation with no fields',
      (body) => {
        expect(toAppError(anHttpError(400, body))).toEqual({ kind: 'validation', fields: {} });
      },
    );

    it('maps any other status to unexpected, keeping the cause', () => {
      const error = anHttpError(500);

      expect(toAppError(error)).toEqual({ kind: 'unexpected', cause: error });
    });
  });

  it('passes an AppError through unchanged', () => {
    const error: AppError = { kind: 'not-found' };

    expect(toAppError(error)).toBe(error);
  });

  it.each([new Error('boom'), 'boom', undefined, { kind: 'mystery' }])(
    'maps %j to unexpected, keeping the cause',
    (thrown) => {
      expect(toAppError(thrown)).toEqual({ kind: 'unexpected', cause: thrown });
    },
  );
});

describe('isAppError', () => {
  it.each<AppError>([
    { kind: 'offline' },
    { kind: 'not-found' },
    { kind: 'validation', fields: { Name: 'Give the garment a name.' } },
    { kind: 'unexpected', cause: new Error('boom') },
  ])('accepts $kind', (error) => {
    expect(isAppError(error)).toBe(true);
  });

  it.each([
    null,
    'offline',
    {},
    { kind: 'mystery' },
    { kind: 'validation' },
    { kind: 'validation', fields: { Name: 3 } },
    { kind: 'unexpected' },
  ])('rejects %j', (value) => {
    expect(isAppError(value)).toBe(false);
  });
});

describe('appErrorMessage', () => {
  it.each<[AppError, string]>([
    [{ kind: 'offline' }, "You're offline. We'll try again when you're back online."],
    [{ kind: 'not-found' }, "We couldn't find that. It may have been removed."],
    [{ kind: 'validation', fields: {} }, 'Some details need another look.'],
    [{ kind: 'unexpected', cause: 'boom' }, 'Something went wrong on our side. Please try again.'],
  ])('describes %j in the app’s voice', (error, message) => {
    expect(appErrorMessage(error)).toBe(message);
  });
});
