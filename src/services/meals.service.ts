import type {MealInput} from '@/lib/features/meals/schemas';
import type {
  MealDetailItem,
  MealDetails,
  MealListItem
} from '@/lib/features/meals/types';
import {parseStoredImage} from '@/lib/images/stored-image';
import type {Nutrient} from '@/lib/nutrition/types';
import {
  findMealById,
  findMealItemsWithNutrients,
  findMealsWithItemNames,
  insertMealWithItems,
  saveMealImage,
  updateMealWithItems,
  type MealRow,
  type NewMealItem
} from '@/repositories/meals.repository';
import {replaceImage} from './image.service';

const MEAL_IMAGE_SIZE = {width: 960, height: 640};

function isOwnedBy(
  meal: Pick<MealRow, 'owner_id'>,
  userId: number | null
): boolean {
  return meal.owner_id !== null && meal.owner_id === userId;
}

export async function getMeals(userId: number | null): Promise<MealListItem[]> {
  const rows = await findMealsWithItemNames(userId);
  const mealMap = new Map<
    number,
    Pick<MealListItem, 'id' | 'name' | 'image' | 'is_mine'> & {items: string[]}
  >();

  for (const row of rows) {
    let meal = mealMap.get(row.meal_id);
    if (!meal) {
      meal = {
        id: row.meal_id,
        name: row.meal_name,
        image: parseStoredImage(row.image),
        is_mine: isOwnedBy(row, userId),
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
      image: meal.image,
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
  items: MealDetailItem[];
} {
  const nutrientMap = new Map<string, Nutrient>();
  const itemMap = new Map<number, MealDetailItem>();

  for (const row of rows) {
    const quantity = parseFloat(row.mi_quantity);

    if (!itemMap.has(row.item_id)) {
      itemMap.set(row.item_id, {
        itemId: row.item_id,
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
  return {
    id: meal.id,
    name: meal.name,
    image: parseStoredImage(meal.image),
    is_mine: isOwnedBy(meal, userId),
    ...summarizeMealItems(rows)
  };
}

function toMealItemRows(items: MealInput['items']): NewMealItem[] {
  return items.map((item) => ({
    item_id: item.itemId,
    quantity: String(item.quantity),
    measurement: item.measurement ?? 'grams'
  }));
}

export async function createMeal(
  input: MealInput,
  ownerId: number | null
): Promise<MealRow> {
  return insertMealWithItems(
    {name: input.name, owner_id: ownerId},
    toMealItemRows(input.items)
  );
}

async function findOwnMeal(
  mealId: number,
  userId: number
): Promise<MealRow | null> {
  const meal = await findMealById(mealId, userId);
  return meal && isOwnedBy(meal, userId) ? meal : null;
}

/** Returns false when the meal is missing or not the user's own. */
export async function updateMeal(
  mealId: number,
  userId: number,
  {name, items}: MealInput
): Promise<boolean> {
  if (!(await findOwnMeal(mealId, userId))) return false;
  await updateMealWithItems(mealId, name, toMealItemRows(items));
  return true;
}

/** Returns an error code, or null when the image was saved. */
export async function updateMealImage(
  mealId: number,
  userId: number,
  data: ArrayBuffer
): Promise<'forbidden' | 'invalidType' | null> {
  const meal = await findOwnMeal(mealId, userId);
  if (!meal) return 'forbidden';

  const replaced = await replaceImage({
    data,
    size: MEAL_IMAGE_SIZE,
    path: `meals/${mealId}.webp`,
    previous: parseStoredImage(meal.image),
    save: (image) => saveMealImage(mealId, image)
  });
  return replaced ? null : 'invalidType';
}
