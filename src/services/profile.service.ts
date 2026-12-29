import type {CurrentUser} from '@/lib/features/auth/types';
import type {
  ProfileDetailsInput,
  ProfileFormErrorCode
} from '@/lib/features/profile/types';
import {
  findUserByEmail,
  saveDetails,
  saveProfileImage
} from '@/repositories/auth.repository';
import {isCurrentPassword} from './auth.service';
import {replaceImage} from './image.service';

const AVATAR_SIZE = {width: 256, height: 256};

/** Returns false when the file is not a supported image. */
export async function updateAvatar(
  user: CurrentUser,
  data: ArrayBuffer
): Promise<boolean> {
  return replaceImage({
    data,
    size: AVATAR_SIZE,
    path: `avatars/${user.id}.webp`,
    previous: user.profile_image,
    save: (image) => saveProfileImage(user.id, image)
  });
}

/** Returns an error code, or null when the details were saved. */
export async function updateDetails(
  user: CurrentUser,
  {name, email, currentPassword = ''}: ProfileDetailsInput
): Promise<ProfileFormErrorCode | null> {
  // The email is used to log in, so a session alone is not enough to change it
  if (email !== user.email) {
    if (!(await isCurrentPassword(user.id, currentPassword))) {
      return 'wrongPassword';
    }
    if (await findUserByEmail(email)) return 'emailTaken';
  }

  await saveDetails(user.id, {name, email});
  return null;
}
