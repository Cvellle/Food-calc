import {z} from 'zod';

const storedImageSchema = z.object({url: z.string().url()});

/** The value of the JSON image columns. */
export type StoredImage = z.infer<typeof storedImageSchema>;

/** The columns are untyped JSON, so anything unexpected counts as no image. */
export function parseStoredImage(value: unknown): StoredImage | null {
  const image = storedImageSchema.safeParse(value);
  return image.success ? image.data : null;
}
