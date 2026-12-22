import { z } from 'zod';
import { listQuery } from '../../utils/validation';

export const BusTicketValidation = {
  create: z.object({
    body: z.object({
      tripId: z.string().min(1),
      seats: z.array(z.string().regex(/^[A-Z]\d{1,2}$/, 'Invalid seat')).min(1, 'Pick at least one seat').max(10),
      passengerName: z.string().trim().min(2).max(80),
      phone: z.string().trim().regex(/^\+?\d{10,14}$/, 'Enter a valid phone number'),
      direction: z.enum(['OUTBOUND', 'RETURN']).default('OUTBOUND'),
      outboundTicketId: z.string().optional(),
      tourPlanId: z.string().optional(),
    }),
  }),
  list: z.object({ query: listQuery.extend({ status: z.string().optional(), tripId: z.string().optional() }) }),
};
