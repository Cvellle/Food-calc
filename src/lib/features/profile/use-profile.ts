'use client';

import {useMutation, useQueryClient} from '@tanstack/react-query';
import {authKeys} from '@/lib/features/auth/auth-keys';
import {updateAvatarAction} from './actions';
import type {AvatarErrorCode} from './types';
import {validateAvatar} from './validate-avatar';

export class AvatarError extends Error {
  constructor(readonly code: AvatarErrorCode) {
    super(code);
  }
}

export function useUpdateAvatar() {
  const queryClient = useQueryClient();
  const refetchUser = () =>
    queryClient.invalidateQueries({queryKey: authKeys.currentUser()});

  return useMutation({
    mutationFn: async (file: File) => {
      const invalid = validateAvatar(file);
      if (invalid) throw new AvatarError(invalid);

      const formData = new FormData();
      formData.set('avatar', file);
      const result = await updateAvatarAction(formData);
      if (!result.success) throw new AvatarError(result.error);
    },
    onSuccess: refetchUser,
    onError: (error) => {
      // The session ended, so the page should show the login prompt
      if (error instanceof AvatarError && error.code === 'unauthorized') {
        return refetchUser();
      }
    }
  });
}
