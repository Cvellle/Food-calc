'use client';

import {useState} from 'react';
import {useTranslations} from 'next-intl';
import {useMealById} from '@/lib/features/meals/use-meals';
import {EditMealForm} from './EditMealForm';
import {MealDetail} from './MealDetail';
import {MealImageButton} from './MealImageButton';

const messageClass = 'mx-auto max-w-3xl py-6 text-gray-600';

export function MealDetailSection({mealId}: {mealId: number}) {
  const t = useTranslations('MealDetail');
  const {data: meal, isError} = useMealById(mealId);
  const [isEditing, setIsEditing] = useState(false);

  if (meal === null) return <p className={messageClass}>{t('notFound')}</p>;
  if (meal === undefined) {
    return isError ? (
      <p role="alert" className={messageClass}>
        {t('error')}
      </p>
    ) : (
      <p className={messageClass}>{t('loading')}</p>
    );
  }

  if (!meal.is_mine) return <MealDetail meal={meal} />;
  if (isEditing) {
    return <EditMealForm meal={meal} onClose={() => setIsEditing(false)} />;
  }

  return (
    <MealDetail
      meal={meal}
      actions={
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="cursor-pointer rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
          >
            {t('edit')}
          </button>
          <MealImageButton mealId={meal.id} hasImage={meal.image !== null} />
        </div>
      }
    />
  );
}
