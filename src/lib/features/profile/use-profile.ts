'use client';

import {useMutation, useQueryClient} from '@tanstack/react-query';
import {authKeys} from '@/lib/features/auth/auth-keys';
import {validateImage} from '@/lib/images/validate-image';
import {
  changePasswordAction,
  updateAvatarAction,
  updateDetailsAction
} from './actions';
import type {
  AvatarErrorCode,
  ProfileFormErrorCode,
  ProfileFormResult
} from './types';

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
      const invalid = validateImage(file);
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

export class ProfileFormError extends Error {
  constructor(readonly code: ProfileFormErrorCode) {
    super(code);
  }
}

function useProfileFormMutation<TInput>(
  action: (input: TInput) => Promise<ProfileFormResult>
) {
  const queryClient = useQueryClient();
  const refetchUser = () =>
    queryClient.invalidateQueries({queryKey: authKeys.currentUser()});

  return useMutation({
    mutationFn: async (input: TInput) => {
      const result = await action(input);
      if (!result.success) throw new ProfileFormError(result.error);
    },
    onSuccess: refetchUser,
    onError: (error) => {
      // The session ended, so the page should show the login prompt
      if (error instanceof ProfileFormError && error.code === 'unauthorized') {
        return refetchUser();
      }
    }
  });
}

export function useUpdateDetails() {
  return useProfileFormMutation(updateDetailsAction);
}

export function useChangePassword() {
  return useProfileFormMutation(changePasswordAction);
}
