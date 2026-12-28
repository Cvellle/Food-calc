import {NextRequest, NextResponse} from 'next/server';
import {clearAuthCookies, getRefreshToken} from '@/lib/auth/cookies';
import {isSameOrigin} from '@/lib/auth/is-same-origin';
import {logout} from '@/services/auth.service';

export async function POST(req: NextRequest) {
  if (!isSameOrigin(req)) {
    return NextResponse.json({error: 'Forbidden'}, {status: 403});
  }

  const token = await getRefreshToken();
  if (token) await logout(token);

  await clearAuthCookies();
  return NextResponse.json({success: true});
}
