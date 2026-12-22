import { z } from 'zod';
import { crudSchemas, dateString, listQuery, money } from '../../utils/validation';

const base = crudSchemas({
  busId: z.string().min(1),
  fromDistrictId: z.string().min(1),
  toDistrictId: z.string().min(1),
  departureAt: z.coerce.date(),
  arrivalAt: z.coerce.date(),
  fare: money.refine((v) => v > 0, 'Fare must be more than 0'),
  boardingPoint: z.string().trim().min(2),
  droppingPoint: z.string().trim().min(2),
  status: z.enum(['SCHEDULED', 'DEPARTED', 'CANCELLED']).optional(),
});

export const BusTripValidation = {
  ...base,
  list: z.object({
    query: listQuery.extend({
      from: z.string().optional(),
      to: z.string().optional(),
      date: dateString.optional(),
      type: z.enum(['AC', 'NON_AC', 'SLEEPER']).optional(),
      maxFare: z.coerce.number().int().optional(),
    }),
  }),
};
