import {z} from 'zod';

export const createMealSchema = z.object({
  name: z.string().trim().min(1),
  items: z
    .array(
      z.object({
        itemId: z.number().int().positive(),
        quantity: z.number().positive(),
        measurement: z.string().optional()
      })
    )
    .min(1)
});

export const updateMealScoreSchema = z.object({
  mealId: z.number().int().positive(),
  score: z.number()
});

export type CreateMealInput = z.infer<typeof createMealSchema>;
export type UpdateMealScoreInput = z.infer<typeof updateMealScoreSchema>;
