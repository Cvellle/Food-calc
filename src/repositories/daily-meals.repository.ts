import {and, asc, eq} from 'drizzle-orm';
import {db} from '@/lib/db';
import {dailyMeals, meals} from '@/lib/db/schema';

export async function findDailyMeals(userId: number) {
  return db
    .select({
      id: dailyMeals.id,
      meal_id: dailyMeals.meal_id,
      name: meals.name,
      consumed_on: dailyMeals.consumed_on
    })
    .from(dailyMeals)
    .innerJoin(meals, eq(meals.id, dailyMeals.meal_id))
    .where(eq(dailyMeals.user_id, userId))
    .orderBy(asc(dailyMeals.consumed_on), asc(dailyMeals.id));
}

export async function insertDailyMeal(
  values: typeof dailyMeals.$inferInsert
): Promise<void> {
  await db.insert(dailyMeals).values(values);
}

/** Matches the user too, so nobody can delete another user's entry. */
export async function deleteDailyMeal(
  id: number,
  userId: number
): Promise<void> {
  await db
    .delete(dailyMeals)
    .where(and(eq(dailyMeals.id, id), eq(dailyMeals.user_id, userId)));
}
