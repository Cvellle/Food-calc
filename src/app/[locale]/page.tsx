import PageLayout from '@/components/PageLayout';
import {getTranslations} from 'next-intl/server';
import ClientIndex from './ClientIndex';

export default async function Index() {
  const t = await getTranslations('Index');

  return (
    <PageLayout title={t('title')}>
      <ClientIndex />
    </PageLayout>
  );
}
