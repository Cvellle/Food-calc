'use server';

import {safeErrorMessage} from '@/lib/db/safe-error-message';
import {createMeal, updateMealScore} from '@/services/meals.service';
import {
  createMealSchema,
  updateMealScoreSchema,
  type CreateMealInput,
  type UpdateMealScoreInput
} from './schemas';
import type {CreateMealResult, UpdateMealScoreResult} from './types';

// Errors are returned because Next.js hides thrown messages in production

export async function createMealAction(
  input: CreateMealInput
): Promise<CreateMealResult> {
  const parsed = createMealSchema.safeParse(input);
  if (!parsed.success) return {success: false, error: 'Invalid meal data'};

  try {
    const {id, name} = await createMeal(parsed.data);
    return {success: true, meal: {id, name}};
  } catch (err) {
    console.error('[createMealAction]', safeErrorMessage(err));
    return {success: false, error: 'Failed to create meal'};
  }
}

export async function updateMealScoreAction(
  input: UpdateMealScoreInput
): Promise<UpdateMealScoreResult> {
  const parsed = updateMealScoreSchema.safeParse(input);
  if (!parsed.success) return {success: false, error: 'Invalid score'};

  try {
    const meal = await updateMealScore(parsed.data.mealId, parsed.data.score);
    if (!meal) return {success: false, error: 'Meal not found'};
    return {success: true};
  } catch (err) {
    console.error('[updateMealScoreAction]', safeErrorMessage(err));
    return {success: false, error: 'Failed to update score'};
  }
}
