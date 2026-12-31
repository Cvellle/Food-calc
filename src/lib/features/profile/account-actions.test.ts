/** @jest-environment node */
import bcrypt from 'bcryptjs';
import * as cookies from '@/lib/auth/cookies';
import {getRequestUser} from '@/lib/auth/request-user';
import * as repository from '@/repositories/auth.repository';
import {changePasswordAction, updateDetailsAction} from './actions';

jest.mock('@/lib/auth/cookies', () => ({
  setAccessToken: jest.fn(),
  setRefreshToken: jest.fn()
}));
jest.mock('@/lib/auth/jwt', () => ({
  signAccessToken: () => 'new-access',
  signRefreshToken: () => 'new-refresh'
}));
jest.mock('@/lib/auth/request-user', () => ({getRequestUser: jest.fn()}));
jest.mock('@/lib/storage/image-storage', () => ({}));
jest.mock('@/repositories/auth.repository', () => ({
  findPasswordHash: jest.fn(),
  findUserByEmail: jest.fn(),
  saveDetails: jest.fn(),
  savePassword: jest.fn()
}));

const repo = jest.mocked(repository);
const user = {
  id: 5,
  name: 'Test',
  email: 'test@example.com',
  roles: null,
  profile_image: null
};
const currentPassword = 'old-secret';
const newPassword = 'new-secret';
const hash = bcrypt.hashSync(currentPassword, 4);

beforeEach(() => {
  jest.resetAllMocks();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.mocked(getRequestUser).mockResolvedValue(user);
  repo.findPasswordHash.mockResolvedValue(hash);
});

describe('updateDetailsAction', () => {
  it('saves a trimmed name without a password', async () => {
    expect(
      await updateDetailsAction({name: ' Ana ', email: user.email})
    ).toEqual({success: true});
    expect(repo.saveDetails).toHaveBeenCalledWith(5, {
      name: 'Ana',
      email: user.email
    });
  });

  it('changes the email with the right password', async () => {
    const email = 'new@example.com';
    expect(
      await updateDetailsAction({name: 'Ana', email, currentPassword})
    ).toEqual({success: true});
    expect(repo.saveDetails).toHaveBeenCalledWith(5, {name: 'Ana', email});
  });

  it.each([undefined, 'wrong'])(
    'rejects an email change with password %s',
    async (password) => {
      expect(
        await updateDetailsAction({
          name: 'Ana',
          email: 'new@example.com',
          currentPassword: password
        })
      ).toEqual({success: false, error: 'wrongPassword'});
      expect(repo.saveDetails).not.toHaveBeenCalled();
    }
  );

  it('rejects an email that is already in use', async () => {
    repo.findUserByEmail.mockResolvedValue({
      ...user,
      id: 6,
      password: hash,
      refresh_token: null,
      confirm_token: null,
      created_at: null
    });
    expect(
      await updateDetailsAction({
        name: 'Ana',
        email: 'taken@example.com',
        currentPassword
      })
    ).toEqual({success: false, error: 'emailTaken'});
    expect(repo.saveDetails).not.toHaveBeenCalled();
  });

  it.each([
    {name: '  ', email: user.email},
    {name: 'Ana', email: 'nope'}
  ])('rejects invalid details %j', async (input) => {
    expect(await updateDetailsAction(input)).toEqual({
      success: false,
      error: 'invalidInput'
    });
  });
});

describe('changePasswordAction', () => {
  it('stores a new hash and replaces the session tokens', async () => {
    expect(await changePasswordAction({currentPassword, newPassword})).toEqual({
      success: true
    });

    const [id, newHash, refreshToken] = repo.savePassword.mock.calls[0];
    expect(id).toBe(5);
    expect(await bcrypt.compare(newPassword, newHash)).toBe(true);
    expect(refreshToken).toBe('new-refresh');
    expect(cookies.setAccessToken).toHaveBeenCalledWith('new-access');
    expect(cookies.setRefreshToken).toHaveBeenCalledWith('new-refresh');
  });

  it('rejects a wrong current password', async () => {
    expect(
      await changePasswordAction({currentPassword: 'wrong', newPassword})
    ).toEqual({success: false, error: 'wrongPassword'});
    expect(repo.savePassword).not.toHaveBeenCalled();
    expect(cookies.setRefreshToken).not.toHaveBeenCalled();
  });

  it.each(['short', 'š'.repeat(37)])(
    'rejects the new password %s',
    async (password) => {
      expect(
        await changePasswordAction({currentPassword, newPassword: password})
      ).toEqual({success: false, error: 'invalidInput'});
    }
  );

  it('rejects guests', async () => {
    jest.mocked(getRequestUser).mockResolvedValue(null);
    expect(await changePasswordAction({currentPassword, newPassword})).toEqual({
      success: false,
      error: 'unauthorized'
    });
  });

  it('keeps the old cookies when saving fails', async () => {
    repo.savePassword.mockRejectedValue(new Error('db down'));
    expect(await changePasswordAction({currentPassword, newPassword})).toEqual({
      success: false,
      error: 'failed'
    });
    expect(cookies.setRefreshToken).not.toHaveBeenCalled();
  });
});
