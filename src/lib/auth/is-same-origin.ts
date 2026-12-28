/**
 * Server Actions reject cross-origin requests automatically; Route Handlers
 * don't. This applies the same Origin check to protect against CSRF.
 */
export function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true;

  const host =
    req.headers.get('x-forwarded-host')?.split(',')[0].trim() ??
    req.headers.get('host');

  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}
