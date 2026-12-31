import {NextRequest, NextResponse} from 'next/server';
import {setAccessToken, setRefreshToken} from '@/lib/auth/cookies';
import {isSameOrigin} from '@/lib/auth/is-same-origin';
import {safeErrorMessage} from '@/lib/db/safe-error-message';
import type {AuthResult} from '@/lib/features/auth/types';
import {isRateLimited} from '@/lib/rate-limit';
import {loginAsTestUser} from '@/services/auth.service';

export async function POST(
  req: NextRequest
): Promise<NextResponse<AuthResult>> {
  if (!isSameOrigin(req)) {
    return NextResponse.json(
      {success: false, error: 'Forbidden'},
      {status: 403}
    );
  }

  // Too many tries from this visitor: stop before any password or database work
  if (await isRateLimited(req, 'test-login')) {
    return NextResponse.json(
      {success: false, error: 'Too many attempts. Try again in a minute.'},
      {status: 429} // 429 means "Too Many Requests"
    );
  }

  try {
    const session = await loginAsTestUser();
    await setAccessToken(session.accessToken);
    await setRefreshToken(session.refreshToken);
    return NextResponse.json({success: true, user: session.user});
  } catch (err) {
    console.error('[POST /api/auth/test-login]', safeErrorMessage(err));
    return NextResponse.json(
      {success: false, error: 'Something went wrong. Please try again.'},
      {status: 500}
    );
  }
}
