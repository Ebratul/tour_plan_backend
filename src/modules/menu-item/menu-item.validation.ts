import { z } from 'zod';
import { crudSchemas, idParam, localized, money } from '../../utils/validation';

export const MenuItemValidation = {
  ...crudSchemas({
    restaurantId: z.string().min(1),
    name: localized,
    category: z.string().trim().min(1).default('Main'),
    price: money.refine((v) => v > 0, 'Price must be more than 0'),
    image: z.string().optional(),
    isAvailable: z.coerce.boolean().default(true),
  }),
  today: z.object({ params: idParam, body: z.object({ onToday: z.boolean(), portions: z.coerce.number().int().min(1).nullable().optional() }) }),
};
