import type {MealItem, Nutrient} from '@/lib/nutrition/types';

export type DailyMeal = {
  id: number;
  name: string;
  /** Calendar day as yyyy-MM-dd, without a time zone. */
  date: string;
  nutrients: Nutrient[];
  items: Omit<MealItem, 'date'>[];
};

export type DailyMealResult = {success: true} | {success: false; error: string};
