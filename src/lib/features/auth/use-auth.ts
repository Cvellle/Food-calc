'use client';

import {useQuery, useMutation, useQueryClient} from '@tanstack/react-query';
import {authKeys} from './auth-keys';
import {fetchCurrentUser, login, logout, register} from './auth-api';
import type {CurrentUser} from './types';
import {STALE_TIMES, GC_TIMES} from '@/lib/query-config';

export function useCurrentUser() {
  return useQuery({
    queryKey: authKeys.currentUser(),
    queryFn: fetchCurrentUser,
    staleTime: STALE_TIMES.fresh,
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

export function useRegister() {
  return useMutation({mutationFn: register});
}

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.setQueryData<CurrentUser | null>(authKeys.currentUser(), null);
    }
  });
}
