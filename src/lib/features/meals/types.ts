import {Nutrient} from '@/lib/nutrition/types';

export interface MealListItem {
  id: number;
  name: string;
  date: Date | undefined;
  ingredients_preview: string;
  /** Owned by the current user; always false for guests. */
  is_mine: boolean;
}

export interface MealDetails {
  id: number;
  name: string;
  nutrients: Nutrient[];
  items: any[];
}

export type CreateMealResult =
  | {success: true; meal: {id: number; name: string}}
  | {success: false; error: string};
