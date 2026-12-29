export type ImageFileError = 'invalidType' | 'tooLarge';

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const IMAGE_MAX_BYTES = 4 * 1024 * 1024;

/** Used in the browser before uploading and again on the server. */
export function validateImage(file: File): ImageFileError | null {
  if (!IMAGE_TYPES.includes(file.type) || file.size === 0) {
    return 'invalidType';
  }
  return file.size > IMAGE_MAX_BYTES ? 'tooLarge' : null;
}
