/** @jest-environment node */
import sharp from 'sharp';
import * as repository from '@/repositories/meals.repository';
import * as storage from '@/lib/storage/image-storage';
import {
  createMeal,
  getMealById,
  getMeals,
  updateMeal,
  updateMealImage
} from './meals.service';

jest.mock('@/repositories/meals.repository');
jest.mock('@/lib/storage/image-storage', () => ({
  uploadImage: jest.fn(),
  deleteImage: jest.fn()
}));

const mocked = jest.mocked(repository);

describe('meals service', () => {
  beforeEach(() => jest.resetAllMocks());

  it('groups items by meal and lists the newest first', async () => {
    mocked.findMealsWithItemNames.mockResolvedValue([
      {
        meal_id: 1,
        meal_name: 'Salad',
        image: null,
        owner_id: 5,
        item_name: 'celery'
      },
      {
        meal_id: 1,
        meal_name: 'Salad',
        image: null,
        owner_id: 5,
        item_name: 'avocado'
      },
      {
        meal_id: 2,
        meal_name: 'Empty',
        image: null,
        owner_id: null,
        item_name: null
      }
    ]);

    const result = await getMeals(5);

    expect(result.map((m) => [m.id, m.ingredients_preview, m.is_mine])).toEqual(
      [
        [2, '', false],
        [1, 'celery, avocado', true]
      ]
    );
  });

  it('adds up nutrients across items', async () => {
    const base = {
      meal_id: 1,
      mi_measurement: 'grams',
      nutrient_name: 'protein',
      nutrient_unit: 'g'
    };
    mocked.findMealById.mockResolvedValue({
      id: 1,
      name: 'Salad',
      image: null,
      owner_id: null
    });
    mocked.findMealItemsWithNutrients.mockResolvedValue([
      {...base, item_id: 1, item_name: 'a', mi_quantity: '200', per_100g: '5'},
      {...base, item_id: 2, item_name: 'b', mi_quantity: '50', per_100g: '10'}
    ]);

    const result = await getMealById(1, null);

    expect(result?.nutrients).toEqual([
      {nutrient: 'protein', unit: 'g', total: 15}
    ]);
    expect(result?.items).toHaveLength(2);
  });

  it('returns null for a missing meal', async () => {
    mocked.findMealById.mockResolvedValue(undefined);

    expect(await getMealById(1, null)).toBeNull();
  });

  it('saves a meal with its items, defaulting to grams', async () => {
    const meal = {id: 7, name: 'Soup', image: null, owner_id: 5};
    mocked.insertMealWithItems.mockResolvedValue(meal);

    const result = await createMeal(
      {name: 'Soup', items: [{itemId: 3, quantity: 50}]},
      5
    );

    expect(mocked.insertMealWithItems).toHaveBeenCalledWith(
      {name: 'Soup', owner_id: 5},
      [{item_id: 3, quantity: '50', measurement: 'grams'}]
    );
    expect(result).toEqual(meal);
  });

  it.each([
    ['the owner', 5, true],
    ['another user', 6, false],
    ['a shared meal', null, false]
  ])('marks and saves edits only for the owner: %s', async (_n, owner, own) => {
    mocked.findMealById.mockResolvedValue({
      id: 7,
      name: 'Soup',
      image: null,
      owner_id: owner
    });
    mocked.findMealItemsWithNutrients.mockResolvedValue([]);

    expect((await getMealById(7, 5))?.is_mine).toBe(own);
    expect(
      await updateMeal(7, 5, {name: 'New', items: [{itemId: 3, quantity: 50}]})
    ).toBe(own);
    expect(mocked.updateMealWithItems.mock.calls).toEqual(
      own
        ? [[7, 'New', [{item_id: 3, quantity: '50', measurement: 'grams'}]]]
        : []
    );
  });

  it('replaces the image of an own meal only', async () => {
    const oldUrl = 'https://blob.example/old.webp';
    const newUrl = 'https://blob.example/new.webp';
    const meal = {id: 7, name: 'Soup', image: {url: oldUrl}, owner_id: 5};
    mocked.findMealById.mockResolvedValue(meal);
    jest.mocked(storage.uploadImage).mockResolvedValue(newUrl);
    const png = await sharp({
      create: {width: 30, height: 30, channels: 3, background: 'red'}
    })
      .png()
      .toBuffer();
    const data = new Uint8Array(png).buffer;

    expect(await updateMealImage(7, 6, data)).toBe('forbidden');
    expect(storage.uploadImage).not.toHaveBeenCalled();

    expect(await updateMealImage(7, 5, data)).toBeNull();
    expect(mocked.saveMealImage).toHaveBeenCalledWith(7, {url: newUrl});
    expect(storage.deleteImage).toHaveBeenCalledWith(oldUrl);
  });
});
