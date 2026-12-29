import type {ProfileImage} from '@/lib/features/profile/types';

export type AuthUser = {
  id: number;
  name: string;
  email: string;
  roles: Record<string, number> | null;
};

export type CurrentUser = AuthUser & {
  profile_image: ProfileImage | null;
};

export type AuthResult = {
  success: boolean;
  error?: string;
  user?: AuthUser;
};
