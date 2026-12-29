import type {AvatarErrorCode} from './types';

export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const AVATAR_MAX_BYTES = 4 * 1024 * 1024;

/** Used in the browser before uploading and again on the server. */
export function validateAvatar(file: File): AvatarErrorCode | null {
  if (!AVATAR_TYPES.includes(file.type) || file.size === 0) {
    return 'invalidType';
  }
  return file.size > AVATAR_MAX_BYTES ? 'tooLarge' : null;
}
