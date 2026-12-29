import {z} from 'zod';

export const addDailyMealSchema = z.object({
  mealId: z.number().int().positive(),
  date: z.string().date()
});

export const dailyMealIdSchema = z.number().int().positive();

export type AddDailyMealInput = z.infer<typeof addDailyMealSchema>;
