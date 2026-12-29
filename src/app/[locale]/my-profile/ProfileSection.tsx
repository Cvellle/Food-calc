'use client';

import {useTranslations} from 'next-intl';
import Link from 'next/link';
import {toast} from 'sonner';
import {ImageUploadButton} from '@/components/ImageUploadButton';
import {UserAvatar} from '@/components/UserAvatar';
import {useCurrentUser} from '@/lib/features/auth/use-auth';
import {AvatarError, useUpdateAvatar} from '@/lib/features/profile/use-profile';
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

  const handleSelect = (file: File) => {
    toast.promise(avatar.mutateAsync(file), {
      loading: t('uploading'),
      success: t('uploaded'),
      error: (err: unknown) =>
        t(`errors.${err instanceof AvatarError ? err.code : 'failed'}`)
    });
  };

  return (
    <div className="mt-6 max-w-xl space-y-6">
      <section className="flex flex-col items-center gap-6 rounded-xl bg-white p-6 shadow-sm sm:flex-row sm:items-start">
        <UserAvatar name={user.name} image={user.profile_image} size="lg" />

        <div className="min-w-0 text-center sm:text-left">
          <p className="text-xl font-semibold break-words">{user.name}</p>
          <p className="text-gray-600 break-words">{user.email}</p>

          <div className="mt-4">
            <ImageUploadButton
              label={t(user.profile_image ? 'changeImage' : 'uploadImage')}
              hint={t('imageHint')}
              disabled={avatar.isPending}
              onSelect={handleSelect}
            />
          </div>
        </div>
      </section>
      <ProfileDetailsForm user={user} />
      <PasswordForm />
    </div>
  );
}
