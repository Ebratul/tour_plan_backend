import type { PaymentPurpose } from '@prisma/client';
import type { PAYMENT_METHODS } from './payment.constant';

export interface PayInput {
  purpose: PaymentPurpose;
  refId: string;
  method: (typeof PAYMENT_METHODS)[number];
}

/** What a payment is for: owner, amount and whether it can still be paid. */
export interface PayableRef {
  userId: string;
  amount: number;
  payable: boolean;
  label: string;
}

/** Swappable provider: the mock today, SSLCommerz or bKash later. */
export interface PaymentProvider {
  name: string;
  charge(input: { amount: number; method: string; reference: string }): Promise<{ ok: boolean; txnId: string }>;
}
