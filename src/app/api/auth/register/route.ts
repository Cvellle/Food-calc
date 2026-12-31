import {NextRequest, NextResponse} from 'next/server';
import {isSameOrigin} from '@/lib/auth/is-same-origin';
import {safeErrorMessage} from '@/lib/db/safe-error-message';
import {registerSchema} from '@/lib/features/auth/schemas';
import type {AuthResult} from '@/lib/features/auth/types';
import {isRateLimited} from '@/lib/rate-limit';
import {register} from '@/services/auth.service';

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
  if (await isRateLimited(req, 'register')) {
    return NextResponse.json(
      {success: false, error: 'Too many attempts. Try again in a minute.'},
      {status: 429} // 429 means "Too Many Requests"
    );
  }

  const body = registerSchema.safeParse(await req.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json(
      {success: false, error: 'Invalid request'},
      {status: 400}
    );
  }

  try {
    const user = await register(body.data, req.nextUrl.origin);
    if (!user) {
      return NextResponse.json(
        {success: false, error: 'Email already registered'},
        {status: 409}
      );
    }
    return NextResponse.json({success: true, user}, {status: 201});
  } catch (err) {
    console.error('[POST /api/auth/register]', safeErrorMessage(err));
    return NextResponse.json(
      {success: false, error: 'Something went wrong. Please try again.'},
      {status: 500}
    );
  }
}
