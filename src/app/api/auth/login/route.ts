import {NextRequest, NextResponse} from 'next/server';
import {setAccessToken, setRefreshToken} from '@/lib/auth/cookies';
import {isSameOrigin} from '@/lib/auth/is-same-origin';
import {safeErrorMessage} from '@/lib/db/safe-error-message';
import {loginSchema} from '@/lib/features/auth/schemas';
import type {AuthResult} from '@/lib/features/auth/types';
import {isRateLimited} from '@/lib/rate-limit';
import {login} from '@/services/auth.service';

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
  if (await isRateLimited(req, 'login')) {
    return NextResponse.json(
      {success: false, error: 'Too many attempts. Try again in a minute.'},
      {status: 429} // 429 means "Too Many Requests"
    );
  }

  const body = loginSchema.safeParse(await req.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json(
      {success: false, error: 'Invalid request'},
      {status: 400}
    );
  }

  try {
    const session = await login(body.data);
    if (!session) {
      return NextResponse.json(
        {success: false, error: 'Invalid credentials'},
        {status: 401}
      );
    }

    if (session === 'unconfirmed') {
      return NextResponse.json(
        {
          success: false,
          error: 'Please confirm your account with the link we emailed you.'
        },
        {status: 403}
      );
    }

    await setAccessToken(session.accessToken);
    await setRefreshToken(session.refreshToken);
    return NextResponse.json({success: true, user: session.user});
  } catch (err) {
    console.error('[POST /api/auth/login]', safeErrorMessage(err));
    return NextResponse.json(
      {success: false, error: 'Something went wrong. Please try again.'},
      {status: 500}
    );
  }
}
