'use client';

import {useState} from 'react';
import {format, parseISO} from 'date-fns';
import {useTranslations} from 'next-intl';
import {
  useAddMealToDay,
  useSelectedDate
} from '@/lib/features/daily-meals/use-daily-meals';
import type {MealListItem} from '@/lib/features/meals/types';
import {MealCard} from './MealCard';

type MealGridProps = {
  meals: MealListItem[];
};

/** Searchable meal cards that can be added to the selected calendar day. */
export function MealGrid({meals}: MealGridProps) {
  const t = useTranslations();
  const {data: selectedDateISO} = useSelectedDate();
  const [search, setSearch] = useState('');
  const addMealToDay = useAddMealToDay();

  const labels = {
    name: t('MealCard.name'),
    allIngredients: t('MealCard.allIngredients'),
    see: t('MealCard.see'),
    add: t('MealCard.add')
  };

  const handleAdd = (mealId: string) => {
    addMealToDay.mutate({
      mealId: Number(mealId),
      date: format(new Date(selectedDateISO), 'yyyy-MM-dd')
    });
  };

  const filtered = meals.filter((m) =>
    m.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="my-4">
        <input
          type="text"
          aria-label={t('MealCard.search')}
          placeholder={t('MealCard.search')}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-sm border border-gray-300 rounded px-3 h-[38px] focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      <p role="status" className="mb-2 min-h-6 text-sm text-emerald-700">
        {addMealToDay.isSuccess &&
          t('DailyMeals.added', {
            date: format(parseISO(addMealToDay.variables.date), 'dd.MM.yyyy')
          })}
      </p>
      {addMealToDay.isError && (
        <p role="alert" className="mb-2 text-sm text-red-600">
          {t('DailyMeals.addError')}
        </p>
      )}

      <div
        className="grid gap-6 justify-center
                    grid-cols-1
                    sm:grid-cols-2
                    md:grid-cols-3
                    lg:grid-cols-4
                    xl:grid-cols-4"
      >
        {filtered.map((meal) => (
          <MealCard key={meal.id} meal={meal} onAdd={handleAdd} labels={labels} />
        ))}
      </div>
    </div>
  );
}
