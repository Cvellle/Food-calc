import {NextResponse} from 'next/server';
import {getAccessToken} from '@/lib/auth/cookies';
import {getCurrentUser} from '@/services/auth.service';

export async function GET() {
  const token = await getAccessToken();
  if (!token) {
    return NextResponse.json({error: 'Unauthorized'}, {status: 401});
  }

  try {
    const user = await getCurrentUser(token);
    if (!user) {
      return NextResponse.json({error: 'User not found'}, {status: 404});
    }
    return NextResponse.json(user);
  } catch {
    return NextResponse.json({error: 'Unauthorized'}, {status: 401});
  }
}
