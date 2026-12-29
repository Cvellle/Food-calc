'use client';

import {useQuery, useMutation, useQueryClient} from '@tanstack/react-query';
import {mealsKeys} from './meals-keys';
import {createMealAction, updateMealScoreAction} from './actions';
import {fetchMeals, fetchMealById} from './meals-api';
import type {CreateMealInput} from './schemas';
import {STALE_TIMES, GC_TIMES} from '@/lib/query-config';
import {runPrediction} from '@/lib/nutrition/runPrediction';

export function useMeals() {
  return useQuery({
    queryKey: mealsKeys.lists(),
    queryFn: fetchMeals,
    staleTime: STALE_TIMES.standard,
    gcTime: GC_TIMES.standard
  });
}

export function useMealById(id: number | string) {
  return useQuery({
    queryKey: mealsKeys.detail(id),
    queryFn: () => fetchMealById(Number(id)),
    staleTime: STALE_TIMES.standard,
    gcTime: GC_TIMES.standard,
    enabled: !!id
  });
}

// The meal is already saved at this point, so a scoring failure must not be
// reported as a failed creation: retrying would save the meal twice.
async function scoreMeal(mealId: number): Promise<void> {
  try {
    const score = await runPrediction(mealId);
    const result = await updateMealScoreAction({mealId, score});
    if (!result.success) throw new Error(result.error);
  } catch (err) {
    console.error('Failed to score meal', mealId, err);
  }
}

export function useCreateMeal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateMealInput) => {
      const result = await createMealAction(payload);
      if (!result.success) throw new Error(result.error);

      await scoreMeal(result.meal.id);
      return result.meal;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey: mealsKeys.lists()});
    }
  });
}
