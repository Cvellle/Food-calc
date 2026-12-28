import type {LoginInput, RegisterInput} from './schemas';
import type {AuthResult, CurrentUser} from './types';

// Failed logins and registrations also return an AuthResult body, so the forms
// can show its error message.
async function postCredentials(
  url: string,
  body: LoginInput | RegisterInput
): Promise<AuthResult> {
  const res = await fetch(url, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(body)
  });
  return res.json();
}

export function login(input: LoginInput): Promise<AuthResult> {
  return postCredentials('/api/auth/login', input);
}

export function register(input: RegisterInput): Promise<AuthResult> {
  return postCredentials('/api/auth/register', input);
}

/** Returns null for guests. */
export async function fetchCurrentUser(): Promise<CurrentUser | null> {
  const res = await fetch('/api/auth/me', {cache: 'no-store'});
  if (res.status === 401 || res.status === 404) return null;
  if (!res.ok) throw new Error('Failed to fetch current user');
  return res.json();
}

export async function logout(): Promise<void> {
  const res = await fetch('/api/auth/logout', {method: 'POST'});
  if (!res.ok) throw new Error('Failed to log out');
}
