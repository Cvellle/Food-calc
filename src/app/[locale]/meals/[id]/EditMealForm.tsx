import {useTranslations} from 'next-intl';
import {toast} from 'sonner';
import type {MealInput} from '@/lib/features/meals/schemas';
import type {MealDetails} from '@/lib/features/meals/types';
import {MealError, useUpdateMeal} from '@/lib/features/meals/use-meals';
import {MealForm} from '../../_components/MealForm';

type Props = {
  meal: MealDetails;
  onClose: () => void;
};

export function EditMealForm({meal, onClose}: Props) {
  const t = useTranslations('MealDetail');
  const updateMeal = useUpdateMeal(meal.id);

  async function handleSubmit(input: MealInput) {
    try {
      await updateMeal.mutateAsync(input);
      toast.success(t('saved'));
      onClose();
    } catch (err) {
      toast.error(
        t(`errors.${err instanceof MealError ? err.code : 'failed'}`)
      );
    }
  }

  return (
    <div className="mx-auto my-8 max-w-xl rounded-2xl border border-gray-100 bg-white p-6 shadow-lg">
      <h1 className="mb-6 text-2xl font-bold">{t('edit')}</h1>
      <MealForm
        initialMeal={{
          name: meal.name,
          items: meal.items.map(({itemId, quantity, measurement}) => ({
            itemId,
            quantity,
            measurement
          }))
        }}
        submitLabel={t('save')}
        isPending={updateMeal.isPending}
        onSubmit={handleSubmit}
      />
      <button
        type="button"
        onClick={onClose}
        disabled={updateMeal.isPending}
        className="mt-3 w-full cursor-pointer rounded border border-gray-300 py-2 hover:bg-gray-50 disabled:opacity-50"
      >
        {t('cancel')}
      </button>
    </div>
  );
}
