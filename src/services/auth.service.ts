import bcrypt from 'bcryptjs';
import {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken
} from '@/lib/auth/jwt';
import type {LoginInput, RegisterInput} from '@/lib/features/auth/schemas';
import type {AuthUser, CurrentUser} from '@/lib/features/auth/types';
import {
  findUserByEmail,
  findUserProfileById,
  hasRefreshToken,
  insertUser,
  updateRefreshToken,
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
  await updateRefreshToken(user.id, refreshToken);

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

/** Throws when the token is invalid; returns null when the user is gone. */
export async function getCurrentUser(
  accessToken: string
): Promise<CurrentUser | null> {
  const payload = verifyAccessToken(accessToken);
  return (await findUserProfileById(payload.sub)) ?? null;
}

/** Throws when the token is invalid; returns null when it was revoked. */
export async function refreshAccessToken(
  refreshToken: string
): Promise<string | null> {
  const {sub, email} = verifyRefreshToken(refreshToken);
  if (!(await hasRefreshToken(sub, refreshToken))) return null;
  return signAccessToken({sub, email});
}

export async function logout(refreshToken: string): Promise<void> {
  try {
    const payload = verifyRefreshToken(refreshToken);
    await updateRefreshToken(payload.sub, null);
  } catch {
    // Logout always succeeds, even with an invalid token
  }
}
