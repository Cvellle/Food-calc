import type {MealDetails, MealListItem} from './types';

export async function fetchMeals(): Promise<MealListItem[]> {
  const res = await fetch('/api/meals');
  if (!res.ok) throw new Error('Failed to fetch meals');
  return res.json();
}

export async function fetchMealById(
  mealId: number
): Promise<MealDetails | null> {
  const res = await fetch(`/api/meals/${mealId}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('Failed to fetch meal');
  return res.json();
}
