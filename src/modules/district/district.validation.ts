import { z } from 'zod';
import { crudSchemas, lat, lng, localized } from '../../utils/validation';

export const DistrictValidation = crudSchemas({
  name: localized,
  slug: z.string().trim().min(2).regex(/^[a-z0-9-]+$/, 'Use lowercase letters, numbers and dashes'),
  division: z.string().trim().min(2),
  lat,
  lng,
});
