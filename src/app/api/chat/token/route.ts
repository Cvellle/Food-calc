import {NextResponse} from 'next/server';
import {signChatToken} from '@/lib/auth/chat-token';
import {getRequestUser} from '@/lib/auth/request-user';
import {safeErrorMessage} from '@/lib/db/safe-error-message';
import type {ChatTokenResponse} from '@/lib/features/chat/schemas';

/** Guests get a null token: they may chat too, under a nickname. */
export async function GET(): Promise<
  NextResponse<ChatTokenResponse | {error: string}>
> {
  try {
    const user = await getRequestUser();
    return NextResponse.json({token: user ? signChatToken(user.name) : null});
  } catch (err) {
    console.error('[GET /api/chat/token]', safeErrorMessage(err));
    return NextResponse.json(
      {error: 'Failed to create chat token'},
      {status: 500}
    );
  }
}
