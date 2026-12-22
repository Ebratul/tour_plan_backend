import { z } from 'zod';
import { crudSchemas } from '../../utils/validation';

export const BusValidation = crudSchemas({
  operatorId: z.string().min(1),
  busNumber: z.string().trim().min(2).max(30),
  type: z.enum(['AC', 'NON_AC', 'SLEEPER']).default('AC'),
  rows: z.coerce.number().int().min(1).max(20).default(10),
  seatsPerRow: z.coerce.number().int().min(1).max(5).default(4),
});
