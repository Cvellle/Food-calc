import {cookies} from 'next/headers';

const ACCESS_TOKEN = 'accessToken';
const REFRESH_TOKEN = 'refreshToken';

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/'
} as const;

export async function getAccessToken(): Promise<string | undefined> {
  return (await cookies()).get(ACCESS_TOKEN)?.value;
}

export async function getRefreshToken(): Promise<string | undefined> {
  return (await cookies()).get(REFRESH_TOKEN)?.value;
}

export async function setAccessToken(token: string): Promise<void> {
  (await cookies()).set(ACCESS_TOKEN, token, {
    ...cookieOptions,
    maxAge: 15 * 60
  });
}

export async function setRefreshToken(token: string): Promise<void> {
  (await cookies()).set(REFRESH_TOKEN, token, {
    ...cookieOptions,
    maxAge: 7 * 24 * 60 * 60
  });
}

export async function clearAuthCookies(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(ACCESS_TOKEN);
  cookieStore.delete(REFRESH_TOKEN);
}
