import {useTranslations} from 'next-intl';
import type {DailyMeal} from '@/lib/features/daily-meals/types';

type DailyMealsListProps = {
  meals: DailyMeal[];
  onRemove: (id: number) => void;
  title: string;
};

export function DailyMealsList({meals, onRemove, title}: DailyMealsListProps) {
  const t = useTranslations('DailyMeals');

  return (
    <div className="space-y-4 rounded-xl border border-green-200 p-4">
      <h2 className="text-xl font-semibold text-green-700">{title}</h2>

      {meals.length === 0 && (
        <p className="text-sm text-gray-500">{t('empty')}</p>
      )}

      {meals.map((meal) => (
        <div
          key={meal.id}
          className="rounded-lg border border-green-100 bg-white p-3"
        >
          <div className="mb-2 flex items-center justify-between">
            <strong className="text-green-800">{meal.name}</strong>

            <button
              type="button"
              aria-label={t('removeMeal', {name: meal.name})}
              onClick={() => onRemove(meal.id)}
              className="cursor-pointer rounded-md bg-red-600 px-3
                py-1 text-sm font-medium text-white hover:bg-red-500 transition"
            >
              {t('remove')}
            </button>
          </div>

          <ul className="list-disc pl-5 text-sm text-gray-700">
            {meal.items.map((item, i) => (
              <li key={i}>
                {item.name} – {item.quantity} {item.measurement}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
