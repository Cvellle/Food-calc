import {and, eq, inArray, isNull, or, sql} from 'drizzle-orm';
import {db} from '@/lib/db';
import {
  itemNutrients,
  items,
  mealItems,
  meals,
  nutrients
} from '@/lib/db/schema';
import type {StoredImage} from '@/lib/images/stored-image';

export type MealRow = typeof meals.$inferSelect;
export type NewMealItem = Omit<typeof mealItems.$inferInsert, 'id' | 'meal_id'>;

/** Shared meals, plus the user's own when logged in. */
function visibleTo(userId: number | null) {
  return userId === null
    ? isNull(meals.owner_id)
    : or(isNull(meals.owner_id), eq(meals.owner_id, userId));
}

export async function findMealsWithItemNames(userId: number | null) {
  return db
    .select({
      meal_id: meals.id,
      meal_name: meals.name,
      image: meals.image,
      owner_id: meals.owner_id,
      item_name: items.name
    })
    .from(meals)
    .leftJoin(mealItems, eq(mealItems.meal_id, meals.id))
    .leftJoin(items, eq(items.id, mealItems.item_id))
    .where(visibleTo(userId))
    .orderBy(meals.id);
}

export async function findMealById(
  mealId: number,
  userId: number | null
): Promise<MealRow | undefined> {
  const [meal] = await db
    .select()
    .from(meals)
    .where(and(eq(meals.id, mealId), visibleTo(userId)));
  return meal;
}

export async function findMealItemsWithNutrients(mealIds: number[]) {
  return db
    .select({
      meal_id: mealItems.meal_id,
      item_id: mealItems.item_id,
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
    .where(inArray(mealItems.meal_id, mealIds));
}

/**
 * Saves the meal and its items in one transaction, so a failed item insert
 * can't leave an empty meal behind.
 */
export async function insertMealWithItems(
  meal: {name: string; owner_id: number | null},
  rows: NewMealItem[]
): Promise<MealRow> {
  // A batch can't read the first query's result, so take the id it generated
  const mealId = sql`currval(pg_get_serial_sequence('meals', 'id'))`;

  const [[saved]] = await db.batch([
    db.insert(meals).values(meal).returning(),
    db.insert(mealItems).values(rows.map((row) => ({...row, meal_id: mealId})))
  ]);
  return saved;
}

/** Replaces the name and all items together, so a failure changes nothing. */
export async function updateMealWithItems(
  mealId: number,
  name: string,
  rows: NewMealItem[]
): Promise<void> {
  await db.batch([
    db.update(meals).set({name}).where(eq(meals.id, mealId)),
    db.delete(mealItems).where(eq(mealItems.meal_id, mealId)),
    db.insert(mealItems).values(rows.map((row) => ({...row, meal_id: mealId})))
  ]);
}

export async function saveMealImage(
  mealId: number,
  image: StoredImage
): Promise<void> {
  await db.update(meals).set({image}).where(eq(meals.id, mealId));
}
