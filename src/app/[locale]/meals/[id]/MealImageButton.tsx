import {useTranslations} from 'next-intl';
import {toast} from 'sonner';
import {ImageUploadButton} from '@/components/ImageUploadButton';
import {MealError, useUpdateMealImage} from '@/lib/features/meals/use-meals';

type Props = {
  mealId: number;
  hasImage: boolean;
};

export function MealImageButton({mealId, hasImage}: Props) {
  const t = useTranslations('MealDetail');
  const updateImage = useUpdateMealImage(mealId);

  const handleSelect = (file: File) => {
    toast.promise(updateImage.mutateAsync(file), {
      loading: t('uploading'),
      success: t('uploaded'),
      error: (err: unknown) =>
        t(`errors.${err instanceof MealError ? err.code : 'failed'}`)
    });
  };

  return (
    <ImageUploadButton
      label={t(hasImage ? 'changeImage' : 'uploadImage')}
      hint={t('imageHint')}
      disabled={updateImage.isPending}
      onSelect={handleSelect}
    />
  );
}
