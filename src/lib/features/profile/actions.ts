'use server';

import {getRequestUser} from '@/lib/auth/request-user';
import {safeErrorMessage} from '@/lib/db/safe-error-message';
import {updateAvatar} from '@/services/profile.service';
import type {UpdateAvatarResult} from './types';
import {validateAvatar} from './validate-avatar';

export async function updateAvatarAction(
  formData: FormData
): Promise<UpdateAvatarResult> {
  const file = formData.get('avatar');
  if (!(file instanceof File)) return {success: false, error: 'invalidType'};

  const invalid = validateAvatar(file);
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
