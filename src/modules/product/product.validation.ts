import { z } from 'zod';
import { crudSchemas, localized, money, urlList } from '../../utils/validation';

export const ProductValidation = crudSchemas({
  shopId: z.string().min(1),
  name: localized,
  description: localized,
  category: z.string().trim().min(1).max(40).default('General'),
  price: money.refine((v) => v > 0, 'Price must be more than 0'),
  stock: z.coerce.number().int().min(0).max(100_000).default(0),
  images: urlList,
  isActive: z.coerce.boolean().default(true),
});
