/** @jest-environment node */
import {getRequestUser} from '@/lib/auth/request-user';
import * as dailyRepository from '@/repositories/daily-meals.repository';
import * as mealsRepository from '@/repositories/meals.repository';
import {getDailyMeals} from '@/services/daily-meals.service';
import {addDailyMealAction, removeDailyMealAction} from './actions';

jest.mock('@/lib/auth/request-user', () => ({getRequestUser: jest.fn()}));
jest.mock('@/repositories/daily-meals.repository');
jest.mock('@/repositories/meals.repository');

const daily = jest.mocked(dailyRepository);
const meals = jest.mocked(mealsRepository);
const user = {
  id: 5,
  name: 'Test',
  email: 'test@example.com',
  roles: null,
  profile_image: null
};
const input = {mealId: 3, date: '2026-12-29'};

describe('daily meals', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(getRequestUser).mockResolvedValue(user);
    meals.findMealById.mockResolvedValue({id: 3, name: 'Soup', image: null, owner_id: 5});
  });

  it('saves a meal for the logged-in user on the chosen day', async () => {
    expect(await addDailyMealAction(input)).toEqual({success: true});

    expect(meals.findMealById).toHaveBeenCalledWith(3, 5);
    expect(daily.insertDailyMeal).toHaveBeenCalledWith({
      user_id: 5,
      meal_id: 3,
      consumed_on: '2026-12-29'
    });
  });

  it('does not save a meal the user cannot see', async () => {
    meals.findMealById.mockResolvedValue(undefined);

    expect((await addDailyMealAction(input)).success).toBe(false);
    expect(daily.insertDailyMeal).not.toHaveBeenCalled();
  });

  it('rejects an impossible date', async () => {
    const result = await addDailyMealAction({mealId: 3, date: '2026-02-31'});

    expect(result.success).toBe(false);
    expect(daily.insertDailyMeal).not.toHaveBeenCalled();
  });

  it('changes nothing for guests', async () => {
    jest.mocked(getRequestUser).mockResolvedValue(null);

    expect((await addDailyMealAction(input)).success).toBe(false);
    expect((await removeDailyMealAction(1)).success).toBe(false);
    expect(daily.insertDailyMeal).not.toHaveBeenCalled();
    expect(daily.deleteDailyMeal).not.toHaveBeenCalled();
  });

  it("removes only from the user's own entries", async () => {
    expect(await removeDailyMealAction(9)).toEqual({success: true});

    expect(daily.deleteDailyMeal).toHaveBeenCalledWith(9, 5);
  });

  it('gives every entry the nutrients of its own meal', async () => {
    const row = {
      mi_measurement: 'grams',
      mi_quantity: '100',
      nutrient_name: 'protein',
      nutrient_unit: 'g'
    };
    daily.findDailyMeals.mockResolvedValue([
      {id: 1, meal_id: 3, name: 'Soup', consumed_on: '2026-12-28'},
      {id: 2, meal_id: 4, name: 'Rice', consumed_on: '2026-12-29'},
      {id: 3, meal_id: 3, name: 'Soup', consumed_on: '2026-12-29'}
    ]);
    meals.findMealItemsWithNutrients.mockResolvedValue([
      {...row, meal_id: 3, item_id: 1, item_name: 'a', per_100g: '5'},
      {...row, meal_id: 4, item_id: 1, item_name: 'b', per_100g: '7'}
    ]);

    const result = await getDailyMeals(5);

    expect(meals.findMealItemsWithNutrients).toHaveBeenCalledWith([3, 4]);
    expect(result.map((m) => [m.id, m.date, m.nutrients[0].total])).toEqual([
      [1, '2026-12-28', 5],
      [2, '2026-12-29', 7],
      [3, '2026-12-29', 5]
    ]);
  });
});
