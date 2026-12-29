'use client';

import {useQuery, useMutation, useQueryClient} from '@tanstack/react-query';
import {authKeys} from '@/lib/features/auth/auth-keys';
import {useCurrentUser} from '@/lib/features/auth/use-auth';
import {fetchMealById} from '@/lib/features/meals/meals-api';
import {GC_TIMES, STALE_TIMES} from '@/lib/query-config';
import {addDailyMealAction, removeDailyMealAction} from './actions';
import {fetchDailyMeals} from './daily-meals-api';
import {dailyMealsKeys} from './daily-meals-keys';
import type {AddDailyMealInput} from './schemas';
import type {DailyMeal} from './types';

/** Saved meals for logged-in users; a temporary in-memory list for guests. */
export function useDailyMeals() {
  const {data: user} = useCurrentUser();

  return useQuery<DailyMeal[]>({
    queryKey: dailyMealsKeys.list(user?.id ?? null),
    queryFn: user ? fetchDailyMeals : () => [],
    enabled: user !== undefined,
    staleTime: user ? STALE_TIMES.standard : Infinity,
    gcTime: user ? GC_TIMES.standard : Infinity
  });
}

export function useSelectedDate() {
  return useQuery<string>({
    queryKey: dailyMealsKeys.selectedDate(),
    queryFn: () => new Date().toISOString(),
    initialData: new Date().toISOString(),
    staleTime: Infinity,
    gcTime: Infinity
  });
}

export function useSetSelectedDate() {
  const queryClient = useQueryClient();

  return (date: Date) => {
    queryClient.setQueryData<string>(
      dailyMealsKeys.selectedDate(),
      date.toISOString()
    );
  };
}

/**
 * Guests' changes go to the cache, logged-in users' to the database.
 */
function useDailyMealMutation<TInput>(
  save: (input: TInput) => ReturnType<typeof addDailyMealAction>,
  updateGuestList: (
    input: TInput
  ) => Promise<(old: DailyMeal[]) => DailyMeal[]>
) {
  const queryClient = useQueryClient();
  const {data: user} = useCurrentUser();

  return useMutation({
    mutationFn: async (input: TInput) => {
      if (user === undefined) throw new Error('User is not loaded yet');

      if (user === null) {
        const update = await updateGuestList(input);
        queryClient.setQueryData<DailyMeal[]>(
          dailyMealsKeys.list(null),
          (old = []) => update(old)
        );
        return;
      }

      const result = await save(input);
      if (!result.success) throw new Error(result.error);
    },
    onSuccess: () => {
      if (!user) return;
      return queryClient.invalidateQueries({
        queryKey: dailyMealsKeys.list(user.id)
      });
    },
    // The session may have ended, so check who is logged in
    onError: () =>
      queryClient.invalidateQueries({queryKey: authKeys.currentUser()})
  });
}

export function useAddMealToDay() {
  return useDailyMealMutation(
    addDailyMealAction,
    async ({mealId, date}: AddDailyMealInput) => {
      const meal = await fetchMealById(mealId);
      if (!meal) throw new Error('Meal not found');
      return (old) => {
        const id = Math.max(0, ...old.map((entry) => entry.id)) + 1;
        return [...old, {...meal, id, date}];
      };
    }
  );
}

export function useRemoveMealFromDay() {
  return useDailyMealMutation(
    removeDailyMealAction,
    async (id: number) => (old) => old.filter((entry) => entry.id !== id)
  );
}
