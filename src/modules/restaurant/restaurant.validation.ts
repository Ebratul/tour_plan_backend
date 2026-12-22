import { z } from 'zod';
import { crudSchemas, lat, lng, listingStatuses, localized, urlList } from '../../utils/validation';

export const RestaurantValidation = crudSchemas({
  destinationId: z.string().min(1),
  name: localized,
  slug: z.string().trim().regex(/^[a-z0-9-]+$/).optional(),
  description: localized,
  address: z.string().trim().min(3),
  lat,
  lng,
  cuisine: z.array(z.string()).default([]),
  openHours: z.string().default('10:00-22:00'),
  deliveryRadiusKm: z.coerce.number().min(0).max(50).default(5),
  images: urlList,
  phone: z.string().optional(),
  status: z.enum(listingStatuses).optional(),
});
