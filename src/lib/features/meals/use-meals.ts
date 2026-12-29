'use client';

import {useQuery, useMutation, useQueryClient} from '@tanstack/react-query';
import {mealsKeys} from './meals-keys';
import {createMealAction} from './actions';
import {fetchMeals, fetchMealById} from './meals-api';
import type {CreateMealInput} from './schemas';
import {STALE_TIMES, GC_TIMES} from '@/lib/query-config';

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

export function useCreateMeal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateMealInput) => {
      const result = await createMealAction(payload);
      if (!result.success) throw new Error(result.error);
      return result.meal;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({queryKey: mealsKeys.lists()});
    }
  });
}
