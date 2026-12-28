import {DrizzleQueryError} from 'drizzle-orm/errors';

/**
 * Drizzle puts query parameters in its error message. For auth queries those
 * include tokens and password hashes, so log only the underlying cause.
 */
export function safeErrorMessage(err: unknown): string {
  if (err instanceof DrizzleQueryError) {
    return err.cause?.message ?? 'Database query failed';
  }
  return err instanceof Error ? err.message : 'Unknown error';
}
