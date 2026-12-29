import {safeErrorMessage} from '@/lib/db/safe-error-message';
import type {StoredImage} from '@/lib/images/stored-image';
import {deleteImage, uploadImage} from '@/lib/storage/image-storage';

const MAX_INPUT_PIXELS = 50_000_000;
const IMAGE_FORMATS = ['jpeg', 'png', 'webp'];

type ImageSize = {width: number; height: number};

/** Returns null when the data is not a readable JPEG, PNG or WebP image. */
async function toWebp(
  data: ArrayBuffer,
  {width, height}: ImageSize
): Promise<Buffer | null> {
  // Loaded only when needed, since most requests never touch an image
  const {default: sharp} = await import('sharp');
  try {
    const image = sharp(data, {limitInputPixels: MAX_INPUT_PIXELS});
    const {format} = await image.metadata();
    if (!format || !IMAGE_FORMATS.includes(format)) return null;

    return await image
      .rotate() // Applies the camera orientation, which is lost on conversion
      .resize(width, height, {fit: 'cover'})
      .webp()
      .toBuffer();
  } catch {
    return null;
  }
}

// A leftover file is harmless, so a failed delete is only logged
async function deleteQuietly(url: string): Promise<void> {
  try {
    await deleteImage(url);
  } catch (err) {
    console.error('[image] file not deleted:', safeErrorMessage(err));
  }
}

type ReplaceImageOptions = {
  data: ArrayBuffer;
  size: ImageSize;
  path: string;
  previous: StoredImage | null;
  /** Saves the new image in the database. */
  save: (image: StoredImage) => Promise<void>;
};

/** Returns false when the file is not a supported image. */
export async function replaceImage({
  data,
  size,
  path,
  previous,
  save
}: ReplaceImageOptions): Promise<boolean> {
  const image = await toWebp(data, size);
  if (!image) return false;

  const url = await uploadImage(path, image);
  try {
    await save({url});
  } catch (err) {
    await deleteQuietly(url);
    throw err;
  }

  if (previous) await deleteQuietly(previous.url);
  return true;
}
