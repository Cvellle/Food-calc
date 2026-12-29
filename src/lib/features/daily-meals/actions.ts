'use server';

import {getRequestUser} from '@/lib/auth/request-user';
import {safeErrorMessage} from '@/lib/db/safe-error-message';
import {addDailyMeal, removeDailyMeal} from '@/services/daily-meals.service';
import {
  addDailyMealSchema,
  dailyMealIdSchema,
  type AddDailyMealInput
} from './schemas';
import type {DailyMealResult} from './types';

export async function addDailyMealAction(
  input: AddDailyMealInput
): Promise<DailyMealResult> {
  const parsed = addDailyMealSchema.safeParse(input);
  if (!parsed.success) return {success: false, error: 'Invalid daily meal'};

  try {
    const user = await getRequestUser();
    if (!user) return {success: false, error: 'Unauthorized'};

    const added = await addDailyMeal(user.id, parsed.data);
    return added ? {success: true} : {success: false, error: 'Meal not found'};
  } catch (err) {
    console.error('[addDailyMealAction]', safeErrorMessage(err));
    return {success: false, error: 'Failed to add meal'};
  }
}

export async function removeDailyMealAction(
  id: number
): Promise<DailyMealResult> {
  const parsed = dailyMealIdSchema.safeParse(id);
  if (!parsed.success) return {success: false, error: 'Invalid daily meal'};

  try {
    const user = await getRequestUser();
    if (!user) return {success: false, error: 'Unauthorized'};

    await removeDailyMeal(user.id, parsed.data);
    return {success: true};
  } catch (err) {
    console.error('[removeDailyMealAction]', safeErrorMessage(err));
    return {success: false, error: 'Failed to remove meal'};
  }
}
