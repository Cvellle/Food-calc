import {z} from 'zod';

const credentialsSchema = z.object({
  email: z.string().min(1),
  password: z.string().min(1)
});

export const loginSchema = credentialsSchema.extend({
  /** From the link in the welcome email. */
  confirmToken: z.string().optional()
});

export const registerSchema = credentialsSchema.extend({
  name: z.string().min(1)
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
