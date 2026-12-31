/** @jest-environment node */
import bcrypt from 'bcryptjs';
import {DrizzleQueryError} from 'drizzle-orm/errors';
import {NextRequest} from 'next/server';
import {sendWelcomeEmail} from '@/lib/email/send-welcome-email';
import {isRateLimited} from '@/lib/rate-limit';
import * as repository from '@/repositories/auth.repository';

jest.mock('@/lib/email/send-welcome-email');
jest.mock('@/lib/rate-limit');
jest.mock('@/repositories/auth.repository');

type StoredCookie = {value: string; options: Record<string, unknown>};
const mockJar = new Map<string, StoredCookie>();

jest.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) => mockJar.get(name),
    set: (name: string, value: string, options: Record<string, unknown>) =>
      mockJar.set(name, {value, options}),
    delete: (name: string) => mockJar.delete(name)
  })
}));

const mocked = jest.mocked(repository);

const user = {
  id: 1,
  name: 'Test',
  email: 'test@example.com',
  password: bcrypt.hashSync('secret', 4),
  roles: {User: 2001},
  refresh_token: null,
  confirm_token: null,
  profile_image: null,
  created_at: null
};
const credentials = {email: user.email, password: 'secret'};

function post(body?: unknown, origin = 'http://localhost'): NextRequest {
  return new NextRequest('http://localhost/api/auth', {
    method: 'POST',
    headers: {origin, host: 'localhost'},
    body: body ? JSON.stringify(body) : undefined
  });
}

// jwt.ts reads the secrets when it loads, so set them before importing routes
async function loadRoutes() {
  process.env.ACCESS_TOKEN_SECRET = 'test-access';
  process.env.REFRESH_TOKEN_SECRET = 'test-refresh';
  return {
    login: (await import('./login/route')).POST,
    testLogin: (await import('./test-login/route')).POST,
    register: (await import('./register/route')).POST,
    logout: (await import('./logout/route')).POST,
    refresh: (await import('./refresh/route')).POST,
    me: (await import('./me/route')).GET
  };
}

describe('auth routes', () => {
  let routes: Awaited<ReturnType<typeof loadRoutes>>;

  beforeAll(async () => {
    routes = await loadRoutes();
  });

  beforeEach(() => {
    jest.resetAllMocks();
    mockJar.clear();
    mocked.findUserByEmail.mockResolvedValue(user);
  });

  it('logs in, sets both cookies and keeps secrets out of the body', async () => {
    const res = await routes.login(post(credentials));
    const text = await res.text();

    expect(res.status).toBe(200);
    expect(mockJar.get('accessToken')?.options).toEqual({
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      path: '/',
      maxAge: 900
    });
    expect(mockJar.get('refreshToken')?.options.maxAge).toBe(604800);
    expect(mocked.saveRefreshToken).toHaveBeenCalledWith(
      1,
      mockJar.get('refreshToken')?.value
    );
    expect(text).not.toContain(mockJar.get('accessToken')?.value);
    expect(text).not.toContain(user.password);
  });

  it('rejects a wrong password without setting cookies', async () => {
    const res = await routes.login(post({...credentials, password: 'nope'}));

    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({
      success: false,
      error: 'Invalid credentials'
    });
    expect(mockJar.size).toBe(0);
  });

  it.each(['login', 'testLogin', 'register', 'logout'] as const)(
    'rejects a cross-origin %s',
    async (name) => {
      const res = await routes[name](
        post({...credentials, name: 'Test'}, 'https://evil.example')
      );

      expect(res.status).toBe(403);
    }
  );

  it.each(['login', 'testLogin', 'register'] as const)(
    'rejects %s after too many attempts',
    async (name) => {
      jest.mocked(isRateLimited).mockResolvedValue(true);

      const res = await routes[name](post({...credentials, name: 'Test'}));

      expect(res.status).toBe(429);
      expect(mocked.findUserByEmail).not.toHaveBeenCalled();
    }
  );

  it('does not log query parameters when the database fails', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    mocked.saveRefreshToken.mockRejectedValue(
      new DrizzleQueryError('update', ['token-value'], new Error('db down'))
    );

    const res = await routes.login(post(credentials));

    expect(res.status).toBe(500);
    expect(JSON.stringify(log.mock.calls)).toContain('db down');
    expect(JSON.stringify(log.mock.calls)).not.toContain('token-value');
    log.mockRestore();
  });

  it('creates the test user on first use and logs in without a password', async () => {
    mocked.insertUser.mockResolvedValue(user);
    mocked.findUserByEmail.mockResolvedValueOnce(undefined);

    expect((await routes.testLogin(post())).status).toBe(200);
    expect((await routes.testLogin(post())).status).toBe(200);

    expect(mocked.insertUser).toHaveBeenCalledTimes(1);
    expect(mockJar.has('accessToken')).toBe(true);
    expect(mockJar.has('refreshToken')).toBe(true);
  });

  it('logs in to a new account only with the emailed token', async () => {
    const login = (confirmToken?: string) =>
      routes.login(post({...credentials, confirmToken}));
    mocked.findUserByEmail.mockResolvedValue({...user, confirm_token: 'abc'});

    expect((await login()).status).toBe(403);
    expect((await login('wrong')).status).toBe(403);
    expect(mocked.confirmUser).not.toHaveBeenCalled();
    expect(mockJar.size).toBe(0);

    expect((await login('abc')).status).toBe(200);
    expect(mocked.confirmUser).toHaveBeenCalledWith(user.id);
  });

  it('does not save the user when the welcome email fails', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    mocked.findUserByEmail.mockResolvedValue(undefined);
    jest.mocked(sendWelcomeEmail).mockRejectedValue(new Error('smtp down'));

    const res = await routes.register(post({...credentials, name: 'Test'}));

    expect(res.status).toBe(500);
    expect(mocked.insertUser).not.toHaveBeenCalled();
    log.mockRestore();
  });

  it('registers a new user with a hashed password', async () => {
    mocked.findUserByEmail.mockResolvedValue(undefined);
    mocked.insertUser.mockResolvedValue(user);

    const res = await routes.register(post({...credentials, name: 'Test'}));

    expect(res.status).toBe(201);
    const saved = mocked.insertUser.mock.calls[0][0];
    expect(bcrypt.compareSync('secret', saved.password)).toBe(true);
    expect(saved.confirm_token).toBeTruthy();
    expect(sendWelcomeEmail).toHaveBeenCalledWith({
      name: 'Test',
      email: user.email,
      confirmUrl: `http://localhost/login?confirm=${saved.confirm_token}`
    });
    expect(await res.text()).not.toContain(user.password);
  });

  it('rejects an email that is already registered', async () => {
    const res = await routes.register(post({...credentials, name: 'Test'}));

    expect(res.status).toBe(409);
    expect(mocked.insertUser).not.toHaveBeenCalled();
  });

  it('returns the current user, refreshes and logs out', async () => {
    mocked.findUserProfileById.mockResolvedValue(user);
    mocked.hasRefreshToken.mockResolvedValue(true);
    await routes.login(post(credentials));

    expect((await routes.me()).status).toBe(200);

    mockJar.delete('accessToken');
    expect((await routes.me()).status).toBe(401);
    expect((await routes.refresh()).status).toBe(200);
    expect((await routes.me()).status).toBe(200);

    const refreshToken = mockJar.get('refreshToken')?.value;
    expect((await routes.logout(post())).status).toBe(200);
    expect(mocked.clearRefreshToken).toHaveBeenCalledWith(1, refreshToken);
    expect(mockJar.size).toBe(0);
  });

  it('clears the cookies on logout even when the database fails', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    await routes.login(post(credentials));
    mocked.clearRefreshToken.mockRejectedValue(new Error('db down'));

    const res = await routes.logout(post());

    expect(res.status).toBe(200);
    expect(mockJar.size).toBe(0);
    expect(log).toHaveBeenCalled();
    log.mockRestore();
  });

  it('does not report a database failure as logged out', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    await routes.login(post(credentials));
    mocked.findUserProfileById.mockRejectedValue(new Error('db down'));
    mocked.hasRefreshToken.mockRejectedValue(new Error('db down'));

    expect((await routes.me()).status).toBe(500);
    expect((await routes.refresh()).status).toBe(500);
    log.mockRestore();
  });

  it('finds the user for server rendering after the access token expires', async () => {
    const {getSessionUser} = await import('@/services/auth.service');
    mocked.findUserProfileById.mockResolvedValue(user);
    mocked.hasRefreshToken.mockResolvedValueOnce(true).mockResolvedValue(false);
    await routes.login(post(credentials));
    const refreshToken = mockJar.get('refreshToken')?.value;

    expect(await getSessionUser('expired', refreshToken)).toBe(user);
    // Revoked
    expect(await getSessionUser('expired', refreshToken)).toBeNull();
    expect(await getSessionUser(undefined, undefined)).toBeNull();
  });

  it('rejects a revoked refresh token', async () => {
    mocked.hasRefreshToken.mockResolvedValue(false);
    await routes.login(post(credentials));
    mockJar.delete('accessToken');

    expect((await routes.refresh()).status).toBe(401);
    expect(mockJar.has('accessToken')).toBe(false);
  });
});
