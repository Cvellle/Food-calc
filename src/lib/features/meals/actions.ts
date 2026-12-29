'use server';

import {getRequestUser} from '@/lib/auth/request-user';
import {safeErrorMessage} from '@/lib/db/safe-error-message';
import {createMeal} from '@/services/meals.service';
import {createMealSchema, type CreateMealInput} from './schemas';
import type {CreateMealResult} from './types';

// Errors are returned because Next.js hides thrown messages in production

export async function createMealAction(
  input: CreateMealInput
): Promise<CreateMealResult> {
  const parsed = createMealSchema.safeParse(input);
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
