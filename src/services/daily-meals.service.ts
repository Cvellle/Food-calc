import type {AddDailyMealInput} from '@/lib/features/daily-meals/schemas';
import type {DailyMeal} from '@/lib/features/daily-meals/types';
import {
  deleteDailyMeal,
  findDailyMeals,
  insertDailyMeal
} from '@/repositories/daily-meals.repository';
import {
  findMealById,
  findMealItemsWithNutrients
} from '@/repositories/meals.repository';
import {summarizeMealItems} from './meals.service';

export async function getDailyMeals(userId: number): Promise<DailyMeal[]> {
  const entries = await findDailyMeals(userId);
  if (entries.length === 0) return [];

  const mealIds = [...new Set(entries.map((entry) => entry.meal_id))];
  const rows = await findMealItemsWithNutrients(mealIds);
  const summaries = new Map(
    mealIds.map((mealId) => [
      mealId,
      summarizeMealItems(rows.filter((row) => row.meal_id === mealId))
    ])
  );

  return entries.map((entry) => ({
    id: entry.id,
    name: entry.name,
    date: entry.consumed_on,
    nutrients: summaries.get(entry.meal_id)?.nutrients ?? [],
    items: summaries.get(entry.meal_id)?.items ?? []
  }));
}

/** Returns false when the meal is missing or belongs to another user. */
export async function addDailyMeal(
  userId: number,
  {mealId, date}: AddDailyMealInput
): Promise<boolean> {
  if (!(await findMealById(mealId, userId))) return false;
  await insertDailyMeal({user_id: userId, meal_id: mealId, consumed_on: date});
  return true;
}

export async function removeDailyMeal(
  userId: number,
  id: number
): Promise<void> {
  await deleteDailyMeal(id, userId);
}
