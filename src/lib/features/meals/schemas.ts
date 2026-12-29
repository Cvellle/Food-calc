import {z} from 'zod';

/** The database allows each item only once per meal. */
export function hasDuplicateItems(items: {itemId: unknown}[]): boolean {
  return new Set(items.map((item) => item.itemId)).size < items.length;
}

export const mealIdSchema = z.number().int().positive();

export const mealSchema = z.object({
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
    .refine((items) => !hasDuplicateItems(items))
});

export type MealInput = z.infer<typeof mealSchema>;
