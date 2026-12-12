import { HttpErrorResponse } from '@angular/common/http';
import { assertNever } from '@shared/util/assert-never';

/**
 * The only error shape stores and components ever see (docs/architecture.md §7.4).
 * Raw errors are mapped to it at the boundary where they happen.
 */
export type AppError =
  | { readonly kind: 'offline' }
  | { readonly kind: 'not-found' }
  | { readonly kind: 'validation'; readonly fields: Readonly<Record<string, string>> }
  | { readonly kind: 'unexpected'; readonly cause: unknown };

export type AppErrorKind = AppError['kind'];

/** Maps anything that was thrown or rejected to an AppError. */
export function toAppError(error: unknown): AppError {
  if (isAppError(error)) {
    return error;
  }
  if (error instanceof HttpErrorResponse) {
    return fromHttpError(error);
  }
  return { kind: 'unexpected', cause: error };
}

export function isAppError(value: unknown): value is AppError {
  if (typeof value !== 'object' || value === null || !('kind' in value)) {
    return false;
  }
  switch (value.kind) {
    case 'offline':
    case 'not-found':
      return true;
    case 'validation':
      return 'fields' in value && isStringRecord(value.fields);
    case 'unexpected':
      return 'cause' in value;
    default:
      return false;
  }
}

/** The default message for an error, in the app's voice. Screens may choose their own. */
export function appErrorMessage(error: AppError): string {
  switch (error.kind) {
    case 'offline':
      return "You're offline. We'll try again when you're back online.";
    case 'not-found':
      return "We couldn't find that. It may have been removed.";
    case 'validation':
      return 'Some details need another look.';
    case 'unexpected':
      return 'Something went wrong on our side. Please try again.';
    default:
      return assertNever(error);
  }
}

function fromHttpError(error: HttpErrorResponse): AppError {
  switch (error.status) {
    case 0: // The request never reached the server.
      return { kind: 'offline' };
    case 404:
      return { kind: 'not-found' };
    case 400:
    case 422:
      return { kind: 'validation', fields: validationFields(error.error) };
    default:
      return { kind: 'unexpected', cause: error };
  }
}

/**
 * Reads the field messages from an ASP.NET Core ValidationProblemDetails body:
 * `{ errors: { fieldName: ['message', …] } }`. Only the first message per field is kept.
 */
function validationFields(body: unknown): Readonly<Record<string, string>> {
  if (typeof body !== 'object' || body === null || !('errors' in body)) {
    return {};
  }
  const { errors } = body;
  if (typeof errors !== 'object' || errors === null) {
    return {};
  }
  const fields: Record<string, string> = {};
  const entries: readonly (readonly [string, unknown])[] = Object.entries(errors);
  for (const [field, messages] of entries) {
    const first: unknown = Array.isArray(messages) ? messages[0] : messages;
    if (typeof first === 'string') {
      fields[field] = first;
    }
  }
  return fields;
}

function isStringRecord(value: unknown): value is Readonly<Record<string, string>> {
  return (
    typeof value === 'object' &&
    value !== null &&
    Object.values(value).every((entry) => typeof entry === 'string')
  );
}
