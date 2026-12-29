export const dailyMealsKeys = {
  all: ['daily-meals'] as const,
  /** Null is the guest list, which exists only in this cache. */
  list: (userId: number | null) =>
    [...dailyMealsKeys.all, 'list', userId] as const,
  selectedDate: () => [...dailyMealsKeys.all, 'selected-date'] as const
};
