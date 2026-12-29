import type {z} from 'zod';
import type {
  changePasswordSchema,
  profileDetailsSchema,
  profileImageSchema
} from './schemas';

export type ProfileImage = z.infer<typeof profileImageSchema>;

export type AvatarErrorCode =
  'invalidType' | 'tooLarge' | 'unauthorized' | 'failed';

export type UpdateAvatarResult =
  {success: true} | {success: false; error: AvatarErrorCode};

export type ProfileDetailsInput = z.infer<typeof profileDetailsSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export type ProfileFormErrorCode =
  'invalidInput' | 'emailTaken' | 'wrongPassword' | 'unauthorized' | 'failed';

export type ProfileFormResult =
  {success: true} | {success: false; error: ProfileFormErrorCode};
