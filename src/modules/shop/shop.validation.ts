import { z } from 'zod';
import { crudSchemas, lat, lng, listingStatuses, localized, urlList } from '../../utils/validation';
import { SHOP_CATEGORIES } from './shop.constant';

export const ShopValidation = crudSchemas({
  destinationId: z.string().min(1),
  name: localized,
  slug: z.string().trim().regex(/^[a-z0-9-]+$/).optional(),
  description: localized,
  category: z.enum(SHOP_CATEGORIES).default('Souvenir'),
  address: z.string().trim().min(3),
  lat,
  lng,
  images: urlList,
  phone: z.string().optional(),
  deliveryRadiusKm: z.coerce.number().min(0).max(50).default(5),
  status: z.enum(listingStatuses).optional(),
});
