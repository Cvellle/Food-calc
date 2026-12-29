import type {StoredImage} from '@/lib/images/stored-image';
import type {ImageFileError} from '@/lib/images/validate-image';
import type {MealItem, Nutrient} from '@/lib/nutrition/types';

export interface MealListItem {
  id: number;
  name: string;
  image: StoredImage | null;
  date: Date | undefined;
  ingredients_preview: string;
  /** Owned by the current user; always false for guests. */
  is_mine: boolean;
}

export type MealDetailItem = Omit<MealItem, 'date'> & {itemId: number};

export interface MealDetails {
  id: number;
  name: string;
  image: StoredImage | null;
  /** Only the owner can edit the meal. */
  is_mine: boolean;
  nutrients: Nutrient[];
  items: MealDetailItem[];
}

export type CreateMealResult =
  | {success: true; meal: {id: number; name: string}}
  | {success: false; error: string};

export type MealErrorCode =
  ImageFileError | 'invalidInput' | 'forbidden' | 'unauthorized' | 'failed';

export type UpdateMealResult =
  {success: true} | {success: false; error: MealErrorCode};
