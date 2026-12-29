import {del, put} from '@vercel/blob';

/** Returns the public URL. Every upload gets a new one, so caches can't show
 * an old avatar. */
export async function uploadAvatar(
  userId: number,
  image: Buffer
): Promise<string> {
  const {url} = await put(`avatars/${userId}.webp`, image, {
    access: 'public',
    addRandomSuffix: true,
    contentType: 'image/webp'
  });
  return url;
}

export async function deleteAvatar(url: string): Promise<void> {
  await del(url);
}
