import {useState, type FormEvent} from 'react';
import {useTranslations} from 'next-intl';
import {toast} from 'sonner';
import {Button} from '@/components/Button';
import {PASSWORD_MIN_LENGTH} from '@/lib/features/profile/schemas';
import {useChangePassword} from '@/lib/features/profile/use-profile';
import {ProfileField} from './ProfileField';
import {ProfileFormError} from './ProfileFormError';

const emptyForm = {currentPassword: '', newPassword: '', repeated: ''};

export function PasswordForm() {
  const t = useTranslations('MyProfile');
  const change = useChangePassword();
  const [form, setForm] = useState(emptyForm);
  const {currentPassword, newPassword, repeated} = form;
  const mismatch = repeated !== '' && repeated !== newPassword;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (mismatch) return;

    change.mutate(
      {currentPassword, newPassword},
      {
        onSuccess: () => {
          setForm(emptyForm);
          toast.success(t('passwordChanged'));
        }
      }
    );
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 rounded-xl bg-white p-6 shadow-sm"
    >
      <h2 className="text-lg font-semibold">{t('password')}</h2>
      <ProfileField
        label={t('currentPassword')}
        type="password"
        autoComplete="current-password"
        value={currentPassword}
        onChange={(e) => setForm({...form, currentPassword: e.target.value})}
      />
      <ProfileField
        label={t('newPassword')}
        type="password"
        autoComplete="new-password"
        minLength={PASSWORD_MIN_LENGTH}
        aria-describedby="password-hint"
        value={newPassword}
        onChange={(e) => setForm({...form, newPassword: e.target.value})}
      />
      <p id="password-hint" className="text-sm text-gray-600">
        {t('passwordHint')}
      </p>
      <ProfileField
        label={t('repeatPassword')}
        type="password"
        autoComplete="new-password"
        aria-invalid={mismatch}
        value={repeated}
        onChange={(e) => setForm({...form, repeated: e.target.value})}
      />
      {mismatch && (
        <p role="alert" className="text-sm text-red-700">
          {t('passwordMismatch')}
        </p>
      )}
      <ProfileFormError error={change.error} />
      <Button disabled={change.isPending}>
        {t(change.isPending ? 'saving' : 'changePassword')}
      </Button>
    </form>
  );
}
