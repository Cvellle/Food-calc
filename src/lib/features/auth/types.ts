export type AuthUser = {
  id: number;
  name: string;
  email: string;
  roles: Record<string, number> | null;
};

export type CurrentUser = AuthUser & {profile_image: unknown};

export type AuthResult = {
  success: boolean;
  error?: string;
  user?: AuthUser;
};
