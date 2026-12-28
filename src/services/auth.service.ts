import bcrypt from 'bcryptjs';
import {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  type TokenPayload
} from '@/lib/auth/jwt';
import type {LoginInput, RegisterInput} from '@/lib/features/auth/schemas';
import type {AuthUser, CurrentUser} from '@/lib/features/auth/types';
import {
  clearRefreshToken,
  findUserByEmail,
  findUserProfileById,
  hasRefreshToken,
  insertUser,
  saveRefreshToken,
  type UserRow
} from '@/repositories/auth.repository';

export type LoginSession = {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
};

function toAuthUser({id, name, email, roles}: UserRow): AuthUser {
  return {id, name, email, roles};
}

/** Returns null when the credentials are wrong. */
export async function login({
  email,
  password
}: LoginInput): Promise<LoginSession | null> {
  const user = await findUserByEmail(email);
  if (!user || !(await bcrypt.compare(password, user.password))) return null;

  const payload = {sub: user.id, email: user.email};
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  await saveRefreshToken(user.id, refreshToken);

  return {user: toAuthUser(user), accessToken, refreshToken};
}

/** Returns null when the email is already registered. */
export async function register({
  name,
  email,
  password
}: RegisterInput): Promise<AuthUser | null> {
  if (await findUserByEmail(email)) return null;

  const hashed = await bcrypt.hash(password, 12);
  return toAuthUser(await insertUser({name, email, password: hashed}));
}

// Keeps an invalid token (null) distinct from a database error (throws)
function verifyOrNull(
  verify: (token: string) => TokenPayload,
  token: string | undefined
): TokenPayload | null {
  if (!token) return null;
  try {
    return verify(token);
  } catch {
    return null;
  }
}

/** Returns null when the token is invalid or the user is gone. */
export async function getCurrentUser(
  accessToken: string | undefined
): Promise<CurrentUser | null> {
  const payload = verifyOrNull(verifyAccessToken, accessToken);
  if (!payload) return null;
  return (await findUserProfileById(payload.sub)) ?? null;
}

/**
 * For server rendering, where cookies can't be written: an expired access
 * token still counts as logged in while the refresh token is valid. The client
 * then renews the access token.
 */
export async function getSessionUser(
  accessToken: string | undefined,
  refreshToken: string | undefined
): Promise<CurrentUser | null> {
  const user = await getCurrentUser(accessToken);
  if (user || !refreshToken) return user;

  const payload = verifyOrNull(verifyRefreshToken, refreshToken);
  if (!payload || !(await hasRefreshToken(payload.sub, refreshToken))) {
    return null;
  }
  return (await findUserProfileById(payload.sub)) ?? null;
}

/** Returns null when the token is invalid, expired or revoked. */
export async function refreshAccessToken(
  refreshToken: string
): Promise<string | null> {
  const payload = verifyOrNull(verifyRefreshToken, refreshToken);
  if (!payload || !(await hasRefreshToken(payload.sub, refreshToken))) {
    return null;
  }
  return signAccessToken({sub: payload.sub, email: payload.email});
}

export async function logout(refreshToken: string): Promise<void> {
  const payload = verifyOrNull(verifyRefreshToken, refreshToken);
  if (payload) await clearRefreshToken(payload.sub, refreshToken);
}
