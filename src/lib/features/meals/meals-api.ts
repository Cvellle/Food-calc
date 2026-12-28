import type {CreateMealInput} from './schemas';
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

export async function createMeal(
  payload: CreateMealInput
): Promise<{id: number; name: string}> {
  const res = await fetch('/api/meals/create', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Failed to create meal');
  return res.json();
}

export async function updateMealScore(
  mealId: number,
  score: number
): Promise<void> {
  const res = await fetch(`/api/meals/${mealId}/score`, {
    method: 'PATCH',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({score})
  });
  if (!res.ok) throw new Error('Failed to update score');
}
