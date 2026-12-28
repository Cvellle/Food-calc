import {NextRequest, NextResponse} from 'next/server';
import {clearAuthCookies, getRefreshToken} from '@/lib/auth/cookies';
import {isSameOrigin} from '@/lib/auth/is-same-origin';
import {safeErrorMessage} from '@/lib/db/safe-error-message';
import {logout} from '@/services/auth.service';

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({error: 'Forbidden'}, {status: 403});
  }

  const token = await getRefreshToken();
  if (token) {
    try {
      await logout(token);
    } catch (err) {
      // Still clear the cookies so the user is logged out in this browser
      console.error('[POST /api/auth/logout]', safeErrorMessage(err));
    }
  }

  await clearAuthCookies();
  return NextResponse.json({success: true});
}
