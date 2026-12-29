import type {DailyMeal} from './types';

export async function fetchDailyMeals(): Promise<DailyMeal[]> {
  const res = await fetch('/api/daily-meals');
  if (!res.ok) throw new Error('Failed to fetch daily meals');
  return res.json();
}
