import type {CurrentUser} from '@/lib/features/auth/types';
import {getSessionUser} from '@/services/auth.service';
import {getAccessToken, getRefreshToken} from './cookies';

/** The logged-in user of the current request, or null for guests. */
export async function getRequestUser(): Promise<CurrentUser | null> {
  return getSessionUser(await getAccessToken(), await getRefreshToken());
}
