'use client';

import {useState} from 'react';
import {useTranslations} from 'next-intl';
import {toast} from 'sonner';
import type {MealInput} from '@/lib/features/meals/schemas';
import {useCreateMeal} from '@/lib/features/meals/use-meals';
import {MealForm} from '../../_components/MealForm';

export default function CreateMealPage() {
  const t = useTranslations('CreateMeal');
  const createMeal = useCreateMeal();
  const [createdCount, setCreatedCount] = useState(0);

  async function handleSubmit(meal: MealInput) {
    try {
      await createMeal.mutateAsync(meal);
      toast.success(t('created', {name: meal.name}));
      setCreatedCount((count) => count + 1);
    } catch {
      toast.error(t('createError'));
    }
  }

  return (
    <div className="max-w-xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">{t('createMeal')}</h1>
      <MealForm
        key={createdCount} // Clears the form after each created meal
        submitLabel={t('createMeal')}
        isPending={createMeal.isPending}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
