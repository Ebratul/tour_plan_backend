import { z } from 'zod';
import { crudSchemas, localized } from '../../utils/validation';

export const FamousFoodValidation = crudSchemas({
  destinationId: z.string().min(1),
  name: localized,
  description: localized,
  image: z.string().optional(),
  priceRange: z.string().optional(),
  spots: z.array(z.object({ name: z.string().min(1), address: z.string().min(1) })).default([]),
});
