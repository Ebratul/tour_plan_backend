import { z } from 'zod';
import { crudSchemas, lat, lng, listQuery, listingStatuses, localized, urlList } from '../../utils/validation';

const schemas = crudSchemas({
  destinationId: z.string().min(1),
  name: localized,
  slug: z.string().trim().regex(/^[a-z0-9-]+$/).optional(),
  description: localized,
  address: z.string().trim().min(3),
  lat,
  lng,
  starRating: z.coerce.number().int().min(1).max(5).default(3),
  amenities: z.array(z.string()).default([]),
  images: urlList,
  videos: urlList,
  checkInTime: z.string().regex(/^\d{2}:\d{2}$/).default('14:00'),
  checkOutTime: z.string().regex(/^\d{2}:\d{2}$/).default('12:00'),
  phone: z.string().optional(),
  status: z.enum(listingStatuses).optional(),
});

export const HotelValidation = {
  ...schemas,
  list: z.object({
    query: listQuery.extend({
      destinationId: z.string().optional(),
      starRating: z.coerce.number().int().min(1).max(5).optional(),
      minPrice: z.coerce.number().int().min(0).optional(),
      maxPrice: z.coerce.number().int().min(0).optional(),
      guests: z.coerce.number().int().min(1).optional(),
      status: z.enum(listingStatuses).optional(),
    }),
  }),
};
