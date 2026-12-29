'use client';

import {useMeals} from '@/lib/features/meals/use-meals';
import {MealGrid} from './MealGrid';

export function MealCatalogSection() {
  const {data: list = [], isPending, error} = useMeals();

  if (isPending) return <p>Loading…</p>;
  if (error) return <p>{error.message}</p>;

  return <MealGrid meals={list} />;
}
