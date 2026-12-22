import { z } from 'zod';
import { idParam, listQuery } from '../../utils/validation';
import { PAYMENT_METHODS, PAYMENT_PURPOSES, PAYMENT_STATUSES } from './payment.constant';

export const PaymentValidation = {
  create: z.object({
    body: z.object({ purpose: z.enum(PAYMENT_PURPOSES), refId: z.string().min(1), method: z.enum(PAYMENT_METHODS) }),
  }),
  list: z.object({ query: listQuery.extend({ status: z.enum(PAYMENT_STATUSES).optional(), purpose: z.enum(PAYMENT_PURPOSES).optional() }) }),
  status: z.object({ params: idParam, body: z.object({ status: z.literal('REFUNDED') }) }),
};
