import {useTranslations} from 'next-intl';
import {ProfileFormError as FormError} from '@/lib/features/profile/use-profile';

export function ProfileFormError({error}: {error: Error | null}) {
  const t = useTranslations('MyProfile.formErrors');
  if (!error) return null;

  return (
    <p role="alert" className="text-sm text-red-700">
      {t(error instanceof FormError ? error.code : 'failed')}
    </p>
  );
}
