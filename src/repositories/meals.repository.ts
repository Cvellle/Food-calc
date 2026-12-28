import {eq} from 'drizzle-orm';
import {db} from '@/lib/db';
import {
  itemNutrients,
  items,
  mealItems,
  meals,
  nutrients
} from '@/lib/db/schema';

export type MealRow = typeof meals.$inferSelect;
export type MealItemRow = typeof mealItems.$inferSelect;
export type NewMealItem = typeof mealItems.$inferInsert;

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

export async function insertMeal(name: string): Promise<MealRow> {
  const [meal] = await db.insert(meals).values({name}).returning();
  return meal;
}

export async function insertMealItems(
  rows: NewMealItem[]
): Promise<MealItemRow[]> {
  return db.insert(mealItems).values(rows).returning();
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
