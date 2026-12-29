import sharp from 'sharp';
import {safeErrorMessage} from '@/lib/db/safe-error-message';
import type {CurrentUser} from '@/lib/features/auth/types';
import {deleteAvatar, uploadAvatar} from '@/lib/storage/avatar-storage';
import {saveProfileImage} from '@/repositories/auth.repository';

const AVATAR_SIZE = 256;
const MAX_INPUT_PIXELS = 50_000_000;
const AVATAR_FORMATS = ['jpeg', 'png', 'webp'];

/** Returns null when the data is not a readable JPEG, PNG or WebP image. */
async function toAvatar(data: ArrayBuffer): Promise<Buffer | null> {
  try {
    const image = sharp(data, {limitInputPixels: MAX_INPUT_PIXELS});
    const {format} = await image.metadata();
    if (!format || !AVATAR_FORMATS.includes(format)) return null;

    return await image
      .rotate() // Applies the camera orientation, which is lost on conversion
      .resize(AVATAR_SIZE, AVATAR_SIZE, {fit: 'cover'})
      .webp()
      .toBuffer();
  } catch {
    return null;
  }
}

// A leftover file is harmless, so a failed delete is only logged
async function deleteQuietly(url: string): Promise<void> {
  try {
    await deleteAvatar(url);
  } catch (err) {
    console.error('[profile] avatar not deleted:', safeErrorMessage(err));
  }
}

/** Returns false when the file is not a supported image. */
export async function updateAvatar(
  user: CurrentUser,
  data: ArrayBuffer
): Promise<boolean> {
  const avatar = await toAvatar(data);
  if (!avatar) return false;

  const url = await uploadAvatar(user.id, avatar);
  try {
    await saveProfileImage(user.id, {url});
  } catch (err) {
    await deleteQuietly(url);
    throw err;
  }

  if (user.profile_image) await deleteQuietly(user.profile_image.url);
  return true;
}
