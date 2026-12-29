'use client';

import {useQuery, useMutation, useQueryClient} from '@tanstack/react-query';
import {useCurrentUser} from '@/lib/features/auth/use-auth';
import {mealsKeys} from './meals-keys';
import {createMealAction} from './actions';
import {fetchMeals, fetchMealById} from './meals-api';
import type {CreateMealInput} from './schemas';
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
