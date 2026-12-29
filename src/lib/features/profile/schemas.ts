import {z} from 'zod';

/** The value stored in users.profile_image. */
export const profileImageSchema = z.object({url: z.string().url()});
