import {getTranslations} from 'next-intl/server';
import {ProfileSection} from './ProfileSection';

export default async function MyProfilePage() {
  const t = await getTranslations('MyProfile');

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold">{t('title')}</h1>
      <ProfileSection />
    </div>
  );
}
