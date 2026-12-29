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

export async function loginAsTestUser(): Promise<void> {
  const res = await fetch('/api/auth/test-login', {method: 'POST'});
  if (!res.ok) throw new Error('Failed to log in as the test user');
}

/**
 * Returns null for guests. If the access token has expired, renews it with the
 * refresh token and tries once more.
 */
export async function fetchCurrentUser({
  signal
}: {signal?: AbortSignal} = {}): Promise<CurrentUser | null> {
  const fetchMe = () => fetch('/api/auth/me', {cache: 'no-store', signal});

  let res = await fetchMe();
  if (res.status === 401) {
    const refresh = await fetch('/api/auth/refresh', {method: 'POST', signal});
    if (refresh.status === 401) return null;
    if (!refresh.ok) throw new Error('Failed to refresh session');
    res = await fetchMe();
  }

  if (res.status === 401) return null;
  if (!res.ok) throw new Error('Failed to fetch current user');
  return res.json();
}

export async function logout(): Promise<void> {
  const res = await fetch('/api/auth/logout', {method: 'POST'});
  if (!res.ok) throw new Error('Failed to log out');
}
