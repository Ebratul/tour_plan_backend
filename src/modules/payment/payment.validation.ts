import { z } from 'zod';
import { idParam, listQuery } from '../../utils/validation';
import { PAYMENT_GATEWAYS, PAYMENT_METHODS, PAYMENT_PURPOSES, PAYMENT_STATUSES } from './payment.constant';

const tranId = z.string().trim().min(1).max(64).regex(/^[\w-]+$/);

export const PaymentValidation = {
  create: z.object({
    body: z.object({ purpose: z.enum(PAYMENT_PURPOSES), refId: z.string().min(1), method: z.enum(PAYMENT_METHODS) }),
  }),
  checkout: z.object({
    body: z.object({ purpose: z.enum(PAYMENT_PURPOSES), refId: z.string().min(1), gateway: z.enum(PAYMENT_GATEWAYS) }),
  }),
  /** SSLCommerz posts a form back; only these two fields are read, everything else is re-checked server side. */
  sslcommerz: z.object({ body: z.object({ tran_id: tranId, val_id: z.string().trim().max(128).optional() }) }),
  bkash: z.object({
    query: z.object({ paymentID: z.string().trim().max(128).optional(), paymentId: z.string().trim().max(128).optional(), status: z.string().max(20).optional() }),
  }),
  list: z.object({ query: listQuery.extend({ status: z.enum(PAYMENT_STATUSES).optional(), purpose: z.enum(PAYMENT_PURPOSES).optional() }) }),
  status: z.object({ params: idParam, body: z.object({ status: z.literal('REFUNDED') }) }),
};
