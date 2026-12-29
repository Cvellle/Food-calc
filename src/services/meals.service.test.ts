/** @jest-environment node */
import * as repository from '@/repositories/meals.repository';
import {createMeal, getMealById, getMeals} from './meals.service';

jest.mock('@/repositories/meals.repository');

const mocked = jest.mocked(repository);

describe('meals service', () => {
  beforeEach(() => jest.resetAllMocks());

  it('groups items by meal and lists the newest first', async () => {
    mocked.findMealsWithItemNames.mockResolvedValue([
      {meal_id: 1, meal_name: 'Salad', item_name: 'celery'},
      {meal_id: 1, meal_name: 'Salad', item_name: 'avocado'},
      {meal_id: 2, meal_name: 'Empty', item_name: null}
    ]);

    const result = await getMeals();

    expect(result.map((m) => [m.id, m.ingredients_preview])).toEqual([
      [2, ''],
      [1, 'celery, avocado']
    ]);
  });

  it('adds up nutrients across items', async () => {
    const base = {
      mi_measurement: 'grams',
      nutrient_name: 'protein',
      nutrient_unit: 'g'
    };
    mocked.findMealById.mockResolvedValue({
      id: 1,
      name: 'Salad',
      health_score: null
    });
    mocked.findMealItemsWithNutrients.mockResolvedValue([
      {...base, item_name: 'a', mi_quantity: '200', per_100g: '5'},
      {...base, item_name: 'b', mi_quantity: '50', per_100g: '10'}
    ]);

    const result = await getMealById(1);

    expect(result?.nutrients).toEqual([
      {nutrient: 'protein', unit: 'g', total: 15}
    ]);
    expect(result?.items).toHaveLength(2);
  });

  it('returns null for a missing meal', async () => {
    mocked.findMealById.mockResolvedValue(undefined);

    expect(await getMealById(1)).toBeNull();
  });

  it('saves a meal with its items, defaulting to grams', async () => {
    const meal = {id: 7, name: 'Soup', health_score: null};
    mocked.insertMealWithItems.mockResolvedValue(meal);

    const result = await createMeal({
      name: 'Soup',
      items: [{itemId: 3, quantity: 50}]
    });

    expect(mocked.insertMealWithItems).toHaveBeenCalledWith('Soup', [
      {item_id: 3, quantity: '50', measurement: 'grams'}
    ]);
    expect(result).toEqual(meal);
  });
});
