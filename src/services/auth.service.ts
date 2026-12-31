import {randomBytes} from 'node:crypto';
import bcrypt from 'bcryptjs';
import {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  type TokenPayload
} from '@/lib/auth/jwt';
import {sendWelcomeEmail} from '@/lib/email/send-welcome-email';
import type {LoginInput, RegisterInput} from '@/lib/features/auth/schemas';
import type {AuthUser, CurrentUser} from '@/lib/features/auth/types';
import type {ChangePasswordInput} from '@/lib/features/profile/types';
import {
  clearRefreshToken,
  confirmUser,
  findPasswordHash,
  findUserByEmail,
  findUserProfileById,
  hasRefreshToken,
  insertUser,
  savePassword,
  saveRefreshToken,
  type UserRow
} from '@/repositories/auth.repository';

// example.com is reserved, so this can never be a real person's address
const TEST_USER = {name: 'Test User', email: 'test.user@example.com'};

export type SessionTokens = {
  accessToken: string;
  refreshToken: string;
};

export type LoginSession = SessionTokens & {user: AuthUser};

function toAuthUser({id, name, email, roles}: UserRow): AuthUser {
  return {id, name, email, roles};
}

async function startSession(user: UserRow): Promise<LoginSession> {
  const payload = {sub: user.id, email: user.email};
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  await saveRefreshToken(user.id, refreshToken);

  return {user: toAuthUser(user), accessToken, refreshToken};
}

/**
 * Returns null when the credentials are wrong. The first login must use the
 * link from the welcome email, which confirms the account.
 */
export async function login({
  email,
  password,
  confirmToken
}: LoginInput): Promise<LoginSession | 'unconfirmed' | null> {
  const user = await findUserByEmail(email);
  if (!user || !(await bcrypt.compare(password, user.password))) return null;

  if (user.confirm_token) {
    if (confirmToken !== user.confirm_token) return 'unconfirmed';
    await confirmUser(user.id);
  }
  return startSession(user);
}

/**
 * Logs in to the test account that all visitors share, creating it on first
 * use. Nobody knows its password, so visitors can't change its email or
 * password.
 */
export async function loginAsTestUser(): Promise<LoginSession> {
  const existing = await findUserByEmail(TEST_USER.email);
  if (existing) return startSession(existing);

  const password = await bcrypt.hash(randomBytes(32).toString('hex'), 12);
  return startSession(await insertUser({...TEST_USER, password}));
}

/** Returns null when the email is already registered. */
export async function register(
  {name, email, password}: RegisterInput,
  siteUrl: string
): Promise<AuthUser | null> {
  if (await findUserByEmail(email)) return null;

  const hashed = await bcrypt.hash(password, 12);
  const confirmToken = randomBytes(32).toString('hex');

  // Sent before saving, so a failed email doesn't leave an account that can't
  // be confirmed. The user can simply register again.
  await sendWelcomeEmail({
    name,
    email,
    confirmUrl: `${siteUrl}/login?confirm=${confirmToken}`
  });
  return toAuthUser(
    await insertUser({
      name,
      email,
      password: hashed,
      confirm_token: confirmToken
    })
  );
}

export async function isCurrentPassword(
  userId: number,
  password: string
): Promise<boolean> {
  const hash = await findPasswordHash(userId);
  return hash !== undefined && (await bcrypt.compare(password, hash));
}

/**
 * Returns new tokens for this session, since the old refresh token stops
 * working. Returns null when the current password is wrong.
 */
export async function changePassword(
  {id, email}: AuthUser,
  {currentPassword, newPassword}: ChangePasswordInput
): Promise<SessionTokens | null> {
  if (!(await isCurrentPassword(id, currentPassword))) return null;

  const payload = {sub: id, email};
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  await savePassword(id, await bcrypt.hash(newPassword, 12), refreshToken);

  return {accessToken, refreshToken};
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
