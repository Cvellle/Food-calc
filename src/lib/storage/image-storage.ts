import {del, put} from '@vercel/blob';

/** Returns the public URL. Every upload gets a new one, so caches can't show
 * an old image. */
export async function uploadImage(
  path: string,
  image: Buffer
): Promise<string> {
  const {url} = await put(path, image, {
    access: 'public',
    addRandomSuffix: true,
    contentType: 'image/webp'
  });
  return url;
}

export async function deleteImage(url: string): Promise<void> {
  await del(url);
}
