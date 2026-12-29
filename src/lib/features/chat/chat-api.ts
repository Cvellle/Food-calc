import {chatTokenResponseSchema} from './schemas';

/** Returns null for guests. */
export async function fetchChatToken(): Promise<string | null> {
  const res = await fetch('/api/chat/token', {cache: 'no-store'});
  if (!res.ok) throw new Error('Failed to fetch chat token');
  return chatTokenResponseSchema.parse(await res.json()).token;
}
