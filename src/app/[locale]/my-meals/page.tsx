import {getTranslations} from 'next-intl/server';
import {MyMealsSection} from './MyMealsSection';

export default async function MyMealsPage() {
  const t = await getTranslations('MyMeals');

  return (
    <div className="mx-auto max-w-7xl py-6">
      <h1 className="px-4 text-2xl font-bold sm:px-6 lg:px-8">{t('title')}</h1>
      <MyMealsSection />
    </div>
  );
}
