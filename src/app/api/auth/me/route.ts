import {NextResponse} from 'next/server';
import {getAccessToken} from '@/lib/auth/cookies';
import {safeErrorMessage} from '@/lib/db/safe-error-message';
import {getCurrentUser} from '@/services/auth.service';

export async function GET() {
  try {
    const user = await getCurrentUser(await getAccessToken());
    if (!user) {
      return NextResponse.json({error: 'Unauthorized'}, {status: 401});
    }
    return NextResponse.json(user);
  } catch (err) {
    console.error('[GET /api/auth/me]', safeErrorMessage(err));
    return NextResponse.json({error: 'Failed to fetch user'}, {status: 500});
  }
}
