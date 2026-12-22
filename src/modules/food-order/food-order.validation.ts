import { z } from 'zod';
import { idParam, listQuery } from '../../utils/validation';

export const ORDER_STATUSES = ['PLACED', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'] as const;

export const FoodOrderValidation = {
  create: z.object({
    body: z.object({
      vendorType: z.enum(['RESTAURANT', 'HOME_KITCHEN']),
      vendorId: z.string().min(1),
      items: z.array(z.object({ itemId: z.string().min(1), qty: z.coerce.number().int().min(1).max(50) })).min(1, 'Add at least one item').max(30),
      deliveryAddress: z.string().trim().min(5),
      phone: z.string().trim().regex(/^\+?\d{10,14}$/, 'Enter a valid phone number'),
      note: z.string().max(300).optional(),
    }),
  }),
  list: z.object({ query: listQuery.extend({ status: z.enum(ORDER_STATUSES).optional(), vendorType: z.enum(['RESTAURANT', 'HOME_KITCHEN']).optional() }) }),
  status: z.object({ params: idParam, body: z.object({ status: z.enum(ORDER_STATUSES) }) }),
};
