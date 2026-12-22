import { z } from 'zod';
import { crudSchemas, listingStatuses } from '../../utils/validation';

export const BusOperatorValidation = crudSchemas({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().regex(/^[a-z0-9-]+$/).optional(),
  counterAddress: z.string().trim().min(3),
  phone: z.string().trim().regex(/^\+?\d{10,14}$/, 'Enter a valid phone number'),
  logo: z.string().optional(),
  status: z.enum(listingStatuses).optional(),
});
