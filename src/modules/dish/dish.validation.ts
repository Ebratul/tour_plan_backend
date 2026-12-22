import { z } from 'zod';
import { crudSchemas, dateString, localized, money } from '../../utils/validation';

export const MEAL_TYPES = ['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER'] as const;

export const DishValidation = crudSchemas({
  kitchenId: z.string().min(1),
  name: localized,
  mealType: z.enum(MEAL_TYPES).default('LUNCH'),
  price: money.refine((v) => v > 0, 'Price must be more than 0'),
  image: z.string().optional(),
  date: dateString.optional(),
  maxPortions: z.coerce.number().int().min(1).max(500),
});
