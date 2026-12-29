'use client';

import {format, isValid, parseISO} from 'date-fns';
import {useTranslations} from 'next-intl';
import Link from 'next/link';
import {useCurrentUser} from '@/lib/features/auth/use-auth';
import {
  useSelectedDate,
  useSetSelectedDate
} from '@/lib/features/daily-meals/use-daily-meals';
import {useMeals} from '@/lib/features/meals/use-meals';
import {MealGrid} from '../_components/MealGrid';

const messageClass = 'px-4 py-6 text-gray-600 sm:px-6 lg:px-8';
const linkClass = 'font-semibold text-emerald-700 underline';

export function MyMealsSection() {
  const t = useTranslations('MyMeals');
  const {data: user} = useCurrentUser();
  const {data: meals = [], isPending, isError} = useMeals();
  const {data: selectedDateISO} = useSelectedDate();
  const setSelectedDate = useSetSelectedDate();

  if (user === null) {
    return (
      <p className={messageClass}>
        {t('loginRequired')}{' '}
        <Link href="/login" className={linkClass}>
          {t('login')}
        </Link>
      </p>
    );
  }
  if (isError) {
    return (
      <p role="alert" className={messageClass}>
        {t('error')}
      </p>
    );
  }
  if (isPending) return <p className={messageClass}>{t('loading')}</p>;

  const myMeals = meals.filter((meal) => meal.is_mine);
  if (myMeals.length === 0) {
    return (
      <p className={messageClass}>
        {t('empty')}{' '}
        <Link href="/meals/create" className={linkClass}>
          {t('create')}
        </Link>
      </p>
    );
  }

  const handleDateChange = (value: string) => {
    const date = parseISO(value);
    if (isValid(date)) setSelectedDate(date);
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 px-4 pt-4 sm:px-6 lg:px-8">
        <label htmlFor="my-meals-date" className="text-sm font-semibold">
          {t('date')}
        </label>
        <input
          id="my-meals-date"
          type="date"
          value={format(new Date(selectedDateISO), 'yyyy-MM-dd')}
          onChange={(e) => handleDateChange(e.target.value)}
          className="h-[38px] rounded border border-gray-300 px-3 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>
      <MealGrid meals={myMeals} />
    </>
  );
}
