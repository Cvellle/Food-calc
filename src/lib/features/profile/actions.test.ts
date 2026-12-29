/** @jest-environment node */
import sharp from 'sharp';
import {getRequestUser} from '@/lib/auth/request-user';
import * as avatarStorage from '@/lib/storage/avatar-storage';
import {saveProfileImage} from '@/repositories/auth.repository';
import {updateAvatarAction} from './actions';

jest.mock('@/lib/auth/request-user', () => ({getRequestUser: jest.fn()}));
jest.mock('@/lib/storage/avatar-storage', () => ({
  uploadAvatar: jest.fn(),
  deleteAvatar: jest.fn()
}));
jest.mock('@/repositories/auth.repository', () => ({
  saveProfileImage: jest.fn()
}));

const storage = jest.mocked(avatarStorage);
const save = jest.mocked(saveProfileImage);
const oldUrl = 'https://blob.example/old.webp';
const newUrl = 'https://blob.example/new.webp';
const user = {
  id: 5,
  name: 'Test',
  email: 'test@example.com',
  roles: null,
  profile_image: {url: oldUrl}
};

function upload(content: BlobPart, type = 'image/png') {
  const formData = new FormData();
  formData.set('avatar', new File([content], 'photo', {type}));
  return updateAvatarAction(formData);
}

async function png(): Promise<Uint8Array<ArrayBuffer>> {
  const image = sharp({
    create: {width: 600, height: 300, channels: 3, background: 'red'}
  });
  return new Uint8Array(await image.png().toBuffer());
}

describe('updateAvatarAction', () => {
  beforeEach(() => {
    jest.resetAllMocks();
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.mocked(getRequestUser).mockResolvedValue(user);
    storage.uploadAvatar.mockResolvedValue(newUrl);
  });

  it('stores a small WebP, saves its URL and deletes the old image', async () => {
    expect(await upload(await png())).toEqual({success: true});

    const [userId, stored] = storage.uploadAvatar.mock.calls[0];
    expect(userId).toBe(5);
    expect(await sharp(stored).metadata()).toMatchObject({
      format: 'webp',
      width: 256,
      height: 256
    });
    expect(save).toHaveBeenCalledWith(5, {url: newUrl});
    expect(storage.deleteAvatar).toHaveBeenCalledWith(oldUrl);
  });

  it('keeps the old image and removes the new one when saving fails', async () => {
    save.mockRejectedValue(new Error('db down'));

    expect(await upload(await png())).toEqual({
      success: false,
      error: 'failed'
    });
    expect(storage.deleteAvatar.mock.calls).toEqual([[newUrl]]);
  });

  it('succeeds even if the old image cannot be deleted', async () => {
    storage.deleteAvatar.mockRejectedValue(new Error('blob down'));

    expect(await upload(await png())).toEqual({success: true});
  });

  it.each([
    ['text posing as an image', 'hello', 'image/png', 'invalidType'],
    [
      'SVG posing as PNG',
      '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>',
      'image/png',
      'invalidType'
    ],
    ['an unsupported type', 'GIF89a', 'image/gif', 'invalidType'],
    [
      'a file over 4 MB',
      'x'.repeat(4 * 1024 * 1024 + 1),
      'image/png',
      'tooLarge'
    ]
  ])('rejects %s', async (_name, content, type, error) => {
    expect(await upload(content, type)).toEqual({success: false, error});
    expect(storage.uploadAvatar).not.toHaveBeenCalled();
  });

  it('rejects guests', async () => {
    jest.mocked(getRequestUser).mockResolvedValue(null);

    expect(await upload(await png())).toEqual({
      success: false,
      error: 'unauthorized'
    });
    expect(storage.uploadAvatar).not.toHaveBeenCalled();
  });
});
