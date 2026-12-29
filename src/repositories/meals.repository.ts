import {eq, sql} from 'drizzle-orm';
import {db} from '@/lib/db';
import {
  itemNutrients,
  items,
  mealItems,
  meals,
  nutrients
} from '@/lib/db/schema';

export type MealRow = typeof meals.$inferSelect;
export type NewMealItem = Omit<typeof mealItems.$inferInsert, 'id' | 'meal_id'>;

export async function findMealsWithItemNames() {
  return db
    .select({
      meal_id: meals.id,
      meal_name: meals.name,
      item_name: items.name
    })
    .from(meals)
    .leftJoin(mealItems, eq(mealItems.meal_id, meals.id))
    .leftJoin(items, eq(items.id, mealItems.item_id))
    .orderBy(meals.id);
}

export async function findMealById(
  mealId: number
): Promise<MealRow | undefined> {
  const [meal] = await db.select().from(meals).where(eq(meals.id, mealId));
  return meal;
}

export async function findMealItemsWithNutrients(mealId: number) {
  return db
    .select({
      mi_quantity: mealItems.quantity,
      mi_measurement: mealItems.measurement,
      item_name: items.name,
      per_100g: itemNutrients.per_100g,
      nutrient_name: nutrients.name,
      nutrient_unit: nutrients.unit
    })
    .from(mealItems)
    .innerJoin(items, eq(items.id, mealItems.item_id))
    .leftJoin(itemNutrients, eq(itemNutrients.item_id, items.id))
    .leftJoin(nutrients, eq(nutrients.id, itemNutrients.nutrient_id))
    .where(eq(mealItems.meal_id, mealId));
}

/**
 * Saves the meal and its items in one transaction, so a failed item insert
 * can't leave an empty meal behind.
 */
export async function insertMealWithItems(
  name: string,
  rows: NewMealItem[]
): Promise<MealRow> {
  // A batch can't read the first query's result, so take the id it generated
  const mealId = sql`currval(pg_get_serial_sequence('meals', 'id'))`;

  const [[meal]] = await db.batch([
    db.insert(meals).values({name}).returning(),
    db.insert(mealItems).values(rows.map((row) => ({...row, meal_id: mealId})))
  ]);
  return meal;
}

export async function updateHealthScore(
  mealId: number,
  healthScore: string
): Promise<MealRow | undefined> {
  const [meal] = await db
    .update(meals)
    .set({health_score: healthScore})
    .where(eq(meals.id, mealId))
    .returning();
  return meal;
}
