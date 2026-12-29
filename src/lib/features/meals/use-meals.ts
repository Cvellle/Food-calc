'use client';

import {useQuery, useMutation, useQueryClient} from '@tanstack/react-query';
import {useCurrentUser} from '@/lib/features/auth/use-auth';
import {mealsKeys} from './meals-keys';
import {
  createMealAction,
  updateMealAction,
  updateMealImageAction
} from './actions';
import {fetchMeals, fetchMealById} from './meals-api';
import type {MealInput} from './schemas';
import type {MealErrorCode, UpdateMealResult} from './types';
import {authKeys} from '@/lib/features/auth/auth-keys';
import {dailyMealsKeys} from '@/lib/features/daily-meals/daily-meals-keys';
import {validateImage} from '@/lib/images/validate-image';
import {STALE_TIMES, GC_TIMES} from '@/lib/query-config';

/** The list includes the user's own meals, so it is cached per user. */
export function useMeals() {
  const {data: user, isPending} = useCurrentUser();

  return useQuery({
    queryKey: mealsKeys.list(user?.id ?? null),
    queryFn: fetchMeals,
    enabled: !isPending,
    staleTime: STALE_TIMES.standard,
    gcTime: GC_TIMES.standard
  });
}

/** Null when the meal is missing or belongs to another user. */
export function useMealById(id: number) {
  const {data: user, isPending} = useCurrentUser();

  return useQuery({
    queryKey: mealsKeys.detail(id, user?.id ?? null),
    queryFn: () => fetchMealById(id),
    enabled: !isPending,
    staleTime: STALE_TIMES.standard,
    gcTime: GC_TIMES.standard
  });
}

export function useCreateMeal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: MealInput) => {
      const result = await createMealAction(payload);
      if (!result.success) throw new Error(result.error);
      return result.meal;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey: mealsKeys.lists()});
    }
  });
}

export class MealError extends Error {
  constructor(readonly code: MealErrorCode) {
    super(code);
  }
}

function useEditMealMutation<TInput>(
  save: (input: TInput) => Promise<UpdateMealResult>
) {
  const queryClient = useQueryClient();
  const {data: user} = useCurrentUser();

  return useMutation({
    mutationFn: async (input: TInput) => {
      const result = await save(input);
      if (!result.success) throw new MealError(result.error);
    },
    // Daily meals show the same name, items and nutrients
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({queryKey: mealsKeys.all}),
        user &&
          queryClient.invalidateQueries({
            queryKey: dailyMealsKeys.list(user.id)
          })
      ]),
    onError: (error) => {
      // The session ended, so the page should stop offering to edit
      if (error instanceof MealError && error.code === 'unauthorized') {
        return queryClient.invalidateQueries({
          queryKey: authKeys.currentUser()
        });
      }
    }
  });
}

export function useUpdateMeal(mealId: number) {
  return useEditMealMutation((input: MealInput) =>
    updateMealAction(mealId, input)
  );
}

export function useUpdateMealImage(mealId: number) {
  return useEditMealMutation(async (file: File): Promise<UpdateMealResult> => {
    const invalid = validateImage(file);
    if (invalid) return {success: false, error: invalid};

    const formData = new FormData();
    formData.set('image', file);
    return updateMealImageAction(mealId, formData);
  });
}
