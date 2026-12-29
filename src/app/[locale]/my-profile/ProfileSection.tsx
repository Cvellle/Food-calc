'use client';

import type {ChangeEvent} from 'react';
import {useTranslations} from 'next-intl';
import Link from 'next/link';
import {toast} from 'sonner';
import {UserAvatar} from '@/components/UserAvatar';
import {useCurrentUser} from '@/lib/features/auth/use-auth';
import {AvatarError, useUpdateAvatar} from '@/lib/features/profile/use-profile';
import {AVATAR_TYPES} from '@/lib/features/profile/validate-avatar';
import {PasswordForm} from './PasswordForm';
import {ProfileDetailsForm} from './ProfileDetailsForm';

const messageClass = 'py-6 text-gray-600';

export function ProfileSection() {
  const t = useTranslations('MyProfile');
  const {data: user, isError} = useCurrentUser();
  const avatar = useUpdateAvatar();

  if (user === null) {
    return (
      <p className={messageClass}>
        {t('loginRequired')}{' '}
        <Link
          href="/login"
          className="font-semibold text-emerald-700 underline"
        >
          {t('login')}
        </Link>
      </p>
    );
  }
  if (user === undefined) {
    return isError ? (
      <p role="alert" className={messageClass}>
        {t('error')}
      </p>
    ) : (
      <p className={messageClass}>{t('loading')}</p>
    );
  }

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      toast.promise(avatar.mutateAsync(file), {
        loading: t('uploading'),
        success: t('uploaded'),
        error: (err: unknown) =>
          t(`errors.${err instanceof AvatarError ? err.code : 'failed'}`)
      });
    }
    e.target.value = ''; // Lets the user pick the same file again
  };

  return (
    <div className="mt-6 max-w-xl space-y-6">
      <section className="flex flex-col items-center gap-6 rounded-xl bg-white p-6 shadow-sm sm:flex-row sm:items-start">
        <UserAvatar name={user.name} image={user.profile_image} size="lg" />

        <div className="min-w-0 text-center sm:text-left">
          <p className="text-xl font-semibold break-words">{user.name}</p>
          <p className="text-gray-600 break-words">{user.email}</p>

          <label
            className={`relative mt-4 inline-block rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition focus-within:ring-2 focus-within:ring-emerald-500 focus-within:ring-offset-2 ${
              avatar.isPending
                ? 'opacity-50'
                : 'cursor-pointer hover:bg-emerald-800'
            }`}
          >
            {t(user.profile_image ? 'changeImage' : 'uploadImage')}
            <input
              type="file"
              accept={AVATAR_TYPES.join(',')}
              disabled={avatar.isPending}
              onChange={handleFileChange}
              aria-describedby="avatar-hint"
              className="sr-only"
            />
          </label>
          <p id="avatar-hint" className="mt-2 text-sm text-gray-600">
            {t('imageHint')}
          </p>
        </div>
      </section>
      <ProfileDetailsForm user={user} />
      <PasswordForm />
    </div>
  );
}
