import type { Payment, PaymentPurpose } from '@prisma/client';
import type { PAYMENT_GATEWAYS, PAYMENT_METHODS } from './payment.constant';

export type PaymentGateway = (typeof PAYMENT_GATEWAYS)[number];

/** Old demo endpoint body (POST /payments). */
export interface PayInput {
  purpose: PaymentPurpose;
  refId: string;
  method: (typeof PAYMENT_METHODS)[number];
}

export interface CheckoutInput {
  purpose: PaymentPurpose;
  refId: string;
  gateway: PaymentGateway;
}

export interface CheckoutResult {
  payment: Payment;
  /** Gateway page to send the browser to; absent for demo payments, which are already paid. */
  redirectUrl?: string;
  replayed: boolean;
}

/** What a payment is for: owner, amount and whether it can still be paid. */
export interface PayableRef {
  userId: string;
  amount: number;
  payable: boolean;
  label: string;
}

/** Where the traveller lands after a gateway: the web app's result page. */
export type ResultStatus = 'paid' | 'failed' | 'cancelled' | 'pending';
