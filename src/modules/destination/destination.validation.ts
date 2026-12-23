import { z } from 'zod';
import { crudSchemas, lat, lng, localized, money, urlList } from '../../utils/validation';

export const DestinationValidation = crudSchemas({
  name: localized,
  slug: z.string().trim().min(2).regex(/^[a-z0-9-]+$/, 'Use lowercase letters, numbers and dashes'),
  districtId: z.string().min(1),
  summary: localized,
  description: localized,
  coverImage: z.string().optional(),
  gallery: urlList,
  bestTime: localized.optional(),
  avgBudgetPerDay: money.default(0),
  lat,
  lng,
  isFeatured: z.coerce.boolean().default(false),
  tags: z.array(z.string().trim().toLowerCase().min(1).max(30)).max(12).default([]),
});
