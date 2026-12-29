export const mealsKeys = {
  all: ['meals'] as const,
  lists: () => [...mealsKeys.all, 'list'] as const,
  list: (userId: number | null) => [...mealsKeys.lists(), userId] as const,
  detail: (id: number, userId: number | null) =>
    [...mealsKeys.all, 'detail', id, userId] as const
};
