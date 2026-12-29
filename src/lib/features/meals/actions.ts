'use server';

import {getRequestUser} from '@/lib/auth/request-user';
import {safeErrorMessage} from '@/lib/db/safe-error-message';
import {validateImage} from '@/lib/images/validate-image';
import {
  createMeal,
  updateMeal,
  updateMealImage
} from '@/services/meals.service';
import {mealIdSchema, mealSchema, type MealInput} from './schemas';
import type {CreateMealResult, UpdateMealResult} from './types';

// Errors are returned because Next.js hides thrown messages in production

export async function createMealAction(
  input: MealInput
): Promise<CreateMealResult> {
  const parsed = mealSchema.safeParse(input);
  if (!parsed.success) return {success: false, error: 'Invalid meal data'};

  try {
    // Guests can still create meals; those are shared
    const user = await getRequestUser();
    const {id, name} = await createMeal(parsed.data, user?.id ?? null);
    return {success: true, meal: {id, name}};
  } catch (err) {
    console.error('[createMealAction]', safeErrorMessage(err));
    return {success: false, error: 'Failed to create meal'};
  }
}

export async function updateMealAction(
  mealId: number,
  input: MealInput
): Promise<UpdateMealResult> {
  const id = mealIdSchema.safeParse(mealId);
  const meal = mealSchema.safeParse(input);
  if (!id.success || !meal.success) {
    return {success: false, error: 'invalidInput'};
  }

  try {
    const user = await getRequestUser();
    if (!user) return {success: false, error: 'unauthorized'};

    const updated = await updateMeal(id.data, user.id, meal.data);
    return updated ? {success: true} : {success: false, error: 'forbidden'};
  } catch (err) {
    console.error('[updateMealAction]', safeErrorMessage(err));
    return {success: false, error: 'failed'};
  }
}

export async function updateMealImageAction(
  mealId: number,
  formData: FormData
): Promise<UpdateMealResult> {
  const id = mealIdSchema.safeParse(mealId);
  if (!id.success) return {success: false, error: 'invalidInput'};

  const file = formData.get('image');
  if (!(file instanceof File)) return {success: false, error: 'invalidType'};

  const invalid = validateImage(file);
  if (invalid) return {success: false, error: invalid};

  try {
    const user = await getRequestUser();
    if (!user) return {success: false, error: 'unauthorized'};

    const error = await updateMealImage(
      id.data,
      user.id,
      await file.arrayBuffer()
    );
    return error ? {success: false, error} : {success: true};
  } catch (err) {
    console.error('[updateMealImageAction]', safeErrorMessage(err));
    return {success: false, error: 'failed'};
  }
}
