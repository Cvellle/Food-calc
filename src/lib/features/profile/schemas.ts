import {z} from 'zod';

/** The value stored in users.profile_image. */
export const profileImageSchema = z.object({url: z.string().url()});

export const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_BYTES = 72; // bcrypt ignores everything after this

export const profileDetailsSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  /** Needed only when the email changes. */
  currentPassword: z.string().optional()
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z
    .string()
    .min(PASSWORD_MIN_LENGTH)
    .refine(
      (value) => new TextEncoder().encode(value).length <= PASSWORD_MAX_BYTES
    )
});
