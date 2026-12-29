import {useState, type FormEvent} from 'react';
import {useTranslations} from 'next-intl';
import {toast} from 'sonner';
import {Button} from '@/components/Button';
import type {CurrentUser} from '@/lib/features/auth/types';
import {useUpdateDetails} from '@/lib/features/profile/use-profile';
import {ProfileField} from './ProfileField';
import {ProfileFormError} from './ProfileFormError';

export function ProfileDetailsForm({user}: {user: CurrentUser}) {
  const t = useTranslations('MyProfile');
  const update = useUpdateDetails();
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [currentPassword, setCurrentPassword] = useState('');
  const emailChanged = email.trim() !== user.email;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    update.mutate(
      {
        name,
        email,
        currentPassword: emailChanged ? currentPassword : undefined
      },
      {
        onSuccess: () => {
          setCurrentPassword('');
          toast.success(t('detailsSaved'));
        }
      }
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl bg-white p-6 shadow-sm"
    >
      <h2 className="text-lg font-semibold">{t('details')}</h2>
      <ProfileField
        label={t('name')}
        autoComplete="name"
        maxLength={100}
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <ProfileField
        label={t('email')}
        type="email"
        autoComplete="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      {emailChanged && (
        <ProfileField
          label={t('confirmEmailChange')}
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
        />
      )}
      <ProfileFormError error={update.error} />
      <Button disabled={update.isPending}>
        {t(update.isPending ? 'saving' : 'save')}
      </Button>
    </form>
  );
}
