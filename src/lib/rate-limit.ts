import {Redis} from 'ioredis';

// Each visitor (IP address) gets 10 tries per route every 60 seconds
const MAX_TRIES = 10;
const WINDOW_SECONDS = 60;

// One connection, reused by every request this server handles.
// Without REDIS_URL (local development, tests) there is no rate limiting.
const redis = process.env.REDIS_URL
  ? new Redis(process.env.REDIS_URL, {
      // Give up after 1 second, so a broken Redis can't block logins
      commandTimeout: 1000
    })
  : null;

/** Counts this request and returns true when the visitor made too many. */
export async function isRateLimited(
  req: Request,
  route: string
): Promise<boolean> {
  if (!redis) return false;

  // Vercel puts the visitor's IP address in this header
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim();
  // One counter per route and visitor, for example "rate-limit:login:1.2.3.4"
  const key = `rate-limit:${route}:${ip ?? 'unknown'}`;

  try {
    // NX: start the counter at 0 only if it doesn't exist yet.
    // EX: Redis deletes it after 60 seconds, which gives the visitor new tries.
    await redis.set(key, 0, 'EX', WINDOW_SECONDS, 'NX');
    // Add 1 and get the new count. Redis does this in one step, so requests
    // arriving at the same time are all counted.
    const tries = await redis.incr(key);
    return tries > MAX_TRIES;
  } catch (err) {
    // If Redis is down, let people log in instead of locking everyone out
    console.error('[rate-limit]', err instanceof Error ? err.message : err);
    return false;
  }
}
