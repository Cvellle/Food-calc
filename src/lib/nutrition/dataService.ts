import {fetchMealById} from '@/lib/features/meals/meals-api';
import type {Nutrient} from './types';

export async function fetchAllNutrients(mealId: number): Promise<Nutrient[]> {
  const meal = await fetchMealById(mealId);
  if (!meal) throw new Error('Failed to fetch nutrients');
  return meal.nutrients;
}
