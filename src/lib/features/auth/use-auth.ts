'use client';

import {useQuery, useMutation, useQueryClient} from '@tanstack/react-query';
import {authKeys} from './auth-keys';
import {
  fetchCurrentUser,
  login,
  loginAsTestUser,
  logout,
  register
} from './auth-api';
import type {CurrentUser} from './types';
import {STALE_TIMES, GC_TIMES} from '@/lib/query-config';

/** Pass the user found during server rendering to avoid a logged-out flash. */
export function useCurrentUser(initialUser?: CurrentUser | null) {
  return useQuery<CurrentUser | null>({
    queryKey: authKeys.currentUser(),
    queryFn: ({signal}) => fetchCurrentUser({signal}),
    initialData: initialUser,
    // A known guest stays one until login invalidates this query
    staleTime: (query) =>
      query.state.data === null ? Infinity : STALE_TIMES.fresh,
    gcTime: GC_TIMES.fresh
  });
}

export function useLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: login,
    onSuccess: (result) => {
      if (result.success) {
        queryClient.invalidateQueries({queryKey: authKeys.currentUser()});
      }
    }
  });
}

export function useTestLogin() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: loginAsTestUser,
    onSuccess: () =>
      queryClient.invalidateQueries({queryKey: authKeys.currentUser()})
  });
}

export function useRegister() {
  return useMutation({mutationFn: register});
}

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logout,
    // A running user request must not restore the user after logout
    onMutate: () =>
      queryClient.cancelQueries({queryKey: authKeys.currentUser()}),
    onSuccess: () => {
      queryClient.setQueryData<CurrentUser | null>(
        authKeys.currentUser(),
        null
      );
    }
  });
}
