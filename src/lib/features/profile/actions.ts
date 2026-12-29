'use server';

import {setAccessToken, setRefreshToken} from '@/lib/auth/cookies';
import {getRequestUser} from '@/lib/auth/request-user';
import {safeErrorMessage} from '@/lib/db/safe-error-message';
import {validateImage} from '@/lib/images/validate-image';
import {changePassword} from '@/services/auth.service';
import {updateAvatar, updateDetails} from '@/services/profile.service';
import {changePasswordSchema, profileDetailsSchema} from './schemas';
import type {
  ChangePasswordInput,
  ProfileDetailsInput,
  ProfileFormResult,
  UpdateAvatarResult
} from './types';

export async function updateAvatarAction(
  formData: FormData
): Promise<UpdateAvatarResult> {
  const file = formData.get('avatar');
  if (!(file instanceof File)) return {success: false, error: 'invalidType'};

  const invalid = validateImage(file);
  if (invalid) return {success: false, error: invalid};

  try {
    const user = await getRequestUser();
    if (!user) return {success: false, error: 'unauthorized'};

    const updated = await updateAvatar(user, await file.arrayBuffer());
    return updated ? {success: true} : {success: false, error: 'invalidType'};
  } catch (err) {
    console.error('[updateAvatarAction]', safeErrorMessage(err));
    return {success: false, error: 'failed'};
  }
}

export async function updateDetailsAction(
  input: ProfileDetailsInput
): Promise<ProfileFormResult> {
  const details = profileDetailsSchema.safeParse(input);
  if (!details.success) return {success: false, error: 'invalidInput'};

  try {
    const user = await getRequestUser();
    if (!user) return {success: false, error: 'unauthorized'};

    const error = await updateDetails(user, details.data);
    return error ? {success: false, error} : {success: true};
  } catch (err) {
    console.error('[updateDetailsAction]', safeErrorMessage(err));
    return {success: false, error: 'failed'};
  }
}

export async function changePasswordAction(
  input: ChangePasswordInput
): Promise<ProfileFormResult> {
  const passwords = changePasswordSchema.safeParse(input);
  if (!passwords.success) return {success: false, error: 'invalidInput'};

  try {
    const user = await getRequestUser();
    if (!user) return {success: false, error: 'unauthorized'};

    const tokens = await changePassword(user, passwords.data);
    if (!tokens) return {success: false, error: 'wrongPassword'};

    await setAccessToken(tokens.accessToken);
    await setRefreshToken(tokens.refreshToken);
    return {success: true};
  } catch (err) {
    console.error('[changePasswordAction]', safeErrorMessage(err));
    return {success: false, error: 'failed'};
  }
}
