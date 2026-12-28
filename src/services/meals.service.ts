import type {CreateMealInput} from '@/lib/features/meals/schemas';
import type {MealDetails, MealListItem} from '@/lib/features/meals/types';
import type {MealItem, Nutrient} from '@/lib/nutrition/types';
import {findItemsByIds} from '@/repositories/items.repository';
import {
  findMealById,
  findMealItemsWithNutrients,
  findMealsWithItemNames,
  insertMeal,
  insertMealItems,
  updateHealthScore,
  type MealRow
} from '@/repositories/meals.repository';

export async function getMeals(): Promise<MealListItem[]> {
  const rows = await findMealsWithItemNames();
  const mealMap = new Map<
    number,
    {id: number; name: string; items: string[]}
  >();

  for (const row of rows) {
    let meal = mealMap.get(row.meal_id);
    if (!meal) {
      meal = {id: row.meal_id, name: row.meal_name, items: []};
      mealMap.set(row.meal_id, meal);
    }
    if (row.item_name) meal.items.push(row.item_name);
  }

  // Newest first
  return Array.from(mealMap.values())
    .reverse()
    .map((meal) => ({
      id: meal.id,
      name: meal.name,
      date: undefined,
      ingredients_preview: meal.items.join(', ')
    }));
}

export async function getMealById(mealId: number): Promise<MealDetails | null> {
  const meal = await findMealById(mealId);
  if (!meal) return null;

  const rows = await findMealItemsWithNutrients(mealId);
  const nutrientMap = new Map<string, Nutrient>();
  const itemMap = new Map<string, Omit<MealItem, 'date'>>();

  for (const row of rows) {
    const quantity = parseFloat(row.mi_quantity);

    if (!itemMap.has(row.item_name)) {
      itemMap.set(row.item_name, {
        name: row.item_name,
        quantity,
        measurement: row.mi_measurement
      });
    }

    if (row.nutrient_name && row.per_100g) {
      const contribution = parseFloat(row.per_100g) * (quantity / 100);
      const existing = nutrientMap.get(row.nutrient_name);
      if (existing) {
        existing.total += contribution;
      } else {
        nutrientMap.set(row.nutrient_name, {
          nutrient: row.nutrient_name,
          unit: row.nutrient_unit ?? '',
          total: contribution
        });
      }
    }
  }

  return {
    id: meal.id,
    name: meal.name,
    nutrients: Array.from(nutrientMap.values()),
    items: Array.from(itemMap.values())
  };
}

export async function createMeal(input: CreateMealInput) {
  const meal = await insertMeal(input.name);

  const insertedItems = await insertMealItems(
    input.items.map((item) => ({
      meal_id: meal.id,
      item_id: item.itemId,
      quantity: String(item.quantity),
      measurement: item.measurement ?? 'grams'
    }))
  );

  const itemRows = await findItemsByIds(
    insertedItems.map((item) => item.item_id)
  );
  const itemsById = new Map(itemRows.map((item) => [item.id, item]));

  return {
    ...meal,
    meal_items: insertedItems.map((item) => ({
      ...item,
      items: itemsById.get(item.item_id)
    }))
  };
}

export async function updateMealScore(
  mealId: number,
  score: number
): Promise<MealRow | null> {
  return (await updateHealthScore(mealId, String(score))) ?? null;
}
