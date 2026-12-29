import type {CreateMealInput} from '@/lib/features/meals/schemas';
import type {MealDetails, MealListItem} from '@/lib/features/meals/types';
import type {MealItem, Nutrient} from '@/lib/nutrition/types';
import {
  findMealById,
  findMealItemsWithNutrients,
  findMealsWithItemNames,
  insertMealWithItems,
  type MealRow
} from '@/repositories/meals.repository';

export async function getMeals(
  userId: number | null
): Promise<MealListItem[]> {
  const rows = await findMealsWithItemNames(userId);
  const mealMap = new Map<
    number,
    {id: number; name: string; is_mine: boolean; items: string[]}
  >();

  for (const row of rows) {
    let meal = mealMap.get(row.meal_id);
    if (!meal) {
      meal = {
        id: row.meal_id,
        name: row.meal_name,
        is_mine: row.owner_id !== null && row.owner_id === userId,
        items: []
      };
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
      is_mine: meal.is_mine,
      ingredients_preview: meal.items.join(', ')
    }));
}

type MealItemRow = Awaited<
  ReturnType<typeof findMealItemsWithNutrients>
>[number];

/** Turns the item and nutrient rows of one meal into items and totals. */
export function summarizeMealItems(rows: MealItemRow[]): {
  nutrients: Nutrient[];
  items: Omit<MealItem, 'date'>[];
} {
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
    nutrients: Array.from(nutrientMap.values()),
    items: Array.from(itemMap.values())
  };
}

/** Returns null when the meal is missing or belongs to another user. */
export async function getMealById(
  mealId: number,
  userId: number | null
): Promise<MealDetails | null> {
  const meal = await findMealById(mealId, userId);
  if (!meal) return null;

  const rows = await findMealItemsWithNutrients([mealId]);
  return {id: meal.id, name: meal.name, ...summarizeMealItems(rows)};
}

export async function createMeal(
  input: CreateMealInput,
  ownerId: number | null
): Promise<MealRow> {
  return insertMealWithItems(
    {name: input.name, owner_id: ownerId},
    input.items.map((item) => ({
      item_id: item.itemId,
      quantity: String(item.quantity),
      measurement: item.measurement ?? 'grams'
    }))
  );
}
