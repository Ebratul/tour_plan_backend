import { z } from 'zod';
import { crudSchemas, lat, lng, listingStatuses, localized, urlList } from '../../utils/validation';

export const HomeKitchenValidation = crudSchemas({
  destinationId: z.string().min(1),
  name: localized,
  slug: z.string().trim().regex(/^[a-z0-9-]+$/).optional(),
  story: localized,
  address: z.string().trim().min(3),
  lat,
  lng,
  deliveryRadiusKm: z.coerce.number().min(0).max(30).default(3),
  images: urlList,
  phone: z.string().optional(),
  status: z.enum(listingStatuses).optional(),
});
