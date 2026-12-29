/** @jest-environment node */
import {signChatToken, verifyChatToken} from '@/lib/auth/chat-token';
import {getRequestUser} from '@/lib/auth/request-user';
import {GET} from './route';

jest.mock('@/lib/auth/request-user', () => ({getRequestUser: jest.fn()}));

const user = {
  id: 1,
  name: 'Ana',
  email: 'ana@example.com',
  roles: null,
  profile_image: null
};

describe('GET /api/chat/token', () => {
  beforeEach(() => {
    process.env.CHAT_TOKEN_SECRET = 'chat-secret';
  });

  it('identifies logged-in users by name', async () => {
    jest.mocked(getRequestUser).mockResolvedValue(user);
    const {token} = await (await GET()).json();
    expect(verifyChatToken(token).name).toBe('Ana');
  });

  it('gives guests a null token', async () => {
    jest.mocked(getRequestUser).mockResolvedValue(null);
    await expect((await GET()).json()).resolves.toEqual({token: null});
  });

  it('fails when the user lookup or the secret is unavailable', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.mocked(getRequestUser).mockRejectedValueOnce(new Error('down'));
    expect((await GET()).status).toBe(500);

    delete process.env.CHAT_TOKEN_SECRET;
    expect(() => signChatToken('Ana')).toThrow('CHAT_TOKEN_SECRET');
    log.mockRestore();
  });
});
