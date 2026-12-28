import {NextResponse} from 'next/server';
import {getRefreshToken, setAccessToken} from '@/lib/auth/cookies';
import {safeErrorMessage} from '@/lib/db/safe-error-message';
import {refreshAccessToken} from '@/services/auth.service';

export async function POST() {
  const token = await getRefreshToken();
  if (!token) {
    return NextResponse.json({error: 'Unauthorized'}, {status: 401});
  }

  try {
    const accessToken = await refreshAccessToken(token);
    if (!accessToken) {
      return NextResponse.json(
        {error: 'Token invalid or expired'},
        {status: 401}
      );
    }

    await setAccessToken(accessToken);
    return NextResponse.json({success: true});
  } catch (err) {
    console.error('[POST /api/auth/refresh]', safeErrorMessage(err));
    return NextResponse.json(
      {error: 'Failed to refresh session'},
      {status: 500}
    );
  }
}
