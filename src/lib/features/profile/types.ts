import type {z} from 'zod';
import type {profileImageSchema} from './schemas';

export type ProfileImage = z.infer<typeof profileImageSchema>;

export type AvatarErrorCode =
  'invalidType' | 'tooLarge' | 'unauthorized' | 'failed';

export type UpdateAvatarResult =
  {success: true} | {success: false; error: AvatarErrorCode};
