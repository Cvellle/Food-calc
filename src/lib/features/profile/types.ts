import type {z} from 'zod';
import type {StoredImage} from '@/lib/images/stored-image';
import type {ImageFileError} from '@/lib/images/validate-image';
import type {changePasswordSchema, profileDetailsSchema} from './schemas';

export type ProfileImage = StoredImage;

export type AvatarErrorCode = ImageFileError | 'unauthorized' | 'failed';

export type UpdateAvatarResult =
  {success: true} | {success: false; error: AvatarErrorCode};

export type ProfileDetailsInput = z.infer<typeof profileDetailsSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export type ProfileFormErrorCode =
  'invalidInput' | 'emailTaken' | 'wrongPassword' | 'unauthorized' | 'failed';

export type ProfileFormResult =
  {success: true} | {success: false; error: ProfileFormErrorCode};
