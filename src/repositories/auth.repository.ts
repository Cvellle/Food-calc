import {and, eq} from 'drizzle-orm';
import {db} from '@/lib/db';
import {users} from '@/lib/db/schema';
import type {CurrentUser} from '@/lib/features/auth/types';

export type UserRow = typeof users.$inferSelect;

export async function findUserByEmail(
  email: string
): Promise<UserRow | undefined> {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  return user;
}

export async function findUserProfileById(
  userId: number
): Promise<CurrentUser | undefined> {
  const [user] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      roles: users.roles,
      profile_image: users.profile_image
    })
    .from(users)
    .where(eq(users.id, userId));
  return user;
}

export async function hasRefreshToken(
  userId: number,
  refreshToken: string
): Promise<boolean> {
  const rows = await db
    .select({id: users.id})
    .from(users)
    .where(and(eq(users.id, userId), eq(users.refresh_token, refreshToken)));
  return rows.length > 0;
}

export async function insertUser(values: {
  name: string;
  email: string;
  password: string;
}): Promise<UserRow> {
  const [user] = await db.insert(users).values(values).returning();
  return user;
}

export async function saveRefreshToken(
  userId: number,
  refreshToken: string
): Promise<void> {
  await db
    .update(users)
    .set({refresh_token: refreshToken})
    .where(eq(users.id, userId));
}

/** Clears the token only if it is still the stored one, so an old session
 * can't end a newer one. */
export async function clearRefreshToken(
  userId: number,
  refreshToken: string
): Promise<void> {
  await db
    .update(users)
    .set({refresh_token: null})
    .where(and(eq(users.id, userId), eq(users.refresh_token, refreshToken)));
}
