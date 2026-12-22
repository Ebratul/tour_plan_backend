import { z } from 'zod';
import { crudSchemas, lat, lng, localized, money } from '../../utils/validation';

export const ATTRACTION_TYPES = ['BEACH', 'HILL', 'WATERFALL', 'ISLAND', 'HISTORIC', 'RELIGIOUS', 'PARK', 'MARKET', 'VIEWPOINT', 'OTHER'] as const;

export const AttractionValidation = crudSchemas({
  destinationId: z.string().min(1),
  name: localized,
  description: localized,
  type: z.enum(ATTRACTION_TYPES).default('OTHER'),
  entryFee: money.default(0),
  openHours: z.string().optional(),
  image: z.string().optional(),
  lat,
  lng,
});
