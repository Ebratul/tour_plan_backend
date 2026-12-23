import crypto from 'node:crypto';
import { Prisma, type Payment, type PaymentPurpose } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { AppError } from '../../utils/AppError';
import { logToDb } from '../../utils/logger';
import { buildCrud, isAdmin, type ListQuery } from '../../utils/crud';
import type { AuthUser } from '../../types/express';
import { NotificationService } from '../notification/notification.service';
import { SettingService } from '../setting/setting.service';
import { PAYABLE_STATES } from './payment.constant';
import { Bkash, Sslcommerz } from './payment.gateway';
import type { CheckoutInput, CheckoutResult, PayableRef, PayInput, PaymentGateway, ResultStatus } from './payment.interface';

const crud = buildCrud({
  model: 'payment',
  label: 'Payment',
  ownerField: 'userId',
  plainSearch: ['txnId', 'refId', 'gatewayTxnId'],
  filters: ['status', 'purpose'],
  sortable: ['createdAt', 'amount'],
  include: { user: { select: { id: true, name: true, email: true } } },
  privateRead: true,
});

const money = (n: number) => `৳${n.toLocaleString('en-US')}`;
const newTxnId = () => `TP${Date.now().toString(36).toUpperCase()}${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
const demoEnabled = () => SettingService.getCached<boolean>('payment_demo_enabled', true) === true;
const api = (path: string) => `${env.PUBLIC_URL.replace(/\/+$/, '')}/api/v1/payments${path}`;

const loadRef = async (purpose: PaymentPurpose, refId: string): Promise<PayableRef | null> => {
  const where = { id: refId, deletedAt: null };
  switch (purpose) {
    case 'HOTEL_BOOKING': {
      const b = await prisma.hotelBooking.findFirst({ where, select: { userId: true, totalAmount: true, status: true } });
      return b && { userId: b.userId, amount: b.totalAmount, payable: b.status === 'CONFIRMED' || b.status === 'PENDING', label: 'hotel booking' };
    }
    case 'BUS_TICKET': {
      const t = await prisma.busTicket.findFirst({ where, select: { userId: true, total: true, status: true } });
      return t && { userId: t.userId, amount: t.total, payable: t.status === 'CONFIRMED' || t.status === 'PENDING', label: 'bus ticket' };
    }
    case 'FOOD_ORDER': {
      const o = await prisma.foodOrder.findFirst({ where, select: { userId: true, total: true, status: true } });
      return o && { userId: o.userId, amount: o.total, payable: o.status !== 'CANCELLED', label: 'food order' };
    }
    case 'SHOP_ORDER': {
      const o = await prisma.shopOrder.findFirst({ where, select: { userId: true, total: true, status: true } });
      return o && { userId: o.userId, amount: o.total, payable: o.status !== 'CANCELLED', label: 'shop order' };
    }
  }
};

const LABELS: Record<PaymentPurpose, string> = { HOTEL_BOOKING: 'hotel booking', BUS_TICKET: 'bus ticket', FOOD_ORDER: 'food order', SHOP_ORDER: 'shop order' };

const notifyPaid = (p: Payment) =>
  NotificationService.notify(p.userId, {
    type: 'PAYMENT',
    title: { en: 'Payment received', bn: 'পেমেন্ট সম্পন্ন' },
    body: { en: `${money(p.amount)} paid for your ${LABELS[p.purpose]}`, bn: `${money(p.amount)} পরিশোধ হয়েছে` },
    href: '/account',
  });

/** Move a payment to PAID exactly once (success redirect and IPN can arrive together). */
const markPaid = async (p: Payment, data: { gatewayTxnId?: string; method?: string }) => {
  const { count } = await prisma.payment.updateMany({
    where: { id: p.id, status: { in: [...PAYABLE_STATES] } },
    data: { status: 'PAID', paidAt: new Date(), failureReason: null, gatewayTxnId: data.gatewayTxnId || undefined, method: data.method || undefined },
  });
  const paid = await prisma.payment.findUniqueOrThrow({ where: { id: p.id } });
  if (count !== 1) return paid;
  notifyPaid(paid);
  // paid twice for the same booking (two tabs, two gateways): give the later one back
  const other = await prisma.payment.findFirst({ where: { purpose: p.purpose, refId: p.refId, status: 'PAID', deletedAt: null, id: { not: p.id } } });
  if (other) {
    logToDb({ level: 'WARN', source: 'payment', message: `Duplicate payment for ${p.purpose} ${p.refId}: refunding ${p.txnId}`, context: { kept: other.txnId } });
    return refundOne(paid);
  }
  return paid;
};

/** A gateway said no. Never overwrites PAID or a refund state. */
const markUnpaid = async (p: Payment, status: 'FAILED' | 'CANCELLED', reason: string) => {
  await prisma.payment.updateMany({ where: { id: p.id, status: 'PENDING' }, data: { status, failureReason: reason.slice(0, 300) } });
  return prisma.payment.findUniqueOrThrow({ where: { id: p.id } });
};

/** Give the money back through the gateway that took it. A refund the gateway did not confirm waits for an admin. */
const refundOne = async (p: Payment): Promise<Payment> => {
  let result: { done: boolean; ref: string; reason?: string; pending?: boolean } = { done: true, ref: '' };
  if (p.provider === 'SSLCOMMERZ') {
    result = p.gatewayTxnId ? await Sslcommerz.refund({ bankTranId: p.gatewayTxnId, amount: p.amount, refId: p.txnId }) : { done: false, ref: '', reason: 'No bank transaction id' };
  } else if (p.provider === 'BKASH') {
    result = p.gatewayRef && p.gatewayTxnId ? await Bkash.refund({ paymentId: p.gatewayRef, trxId: p.gatewayTxnId, amount: p.amount, sku: p.txnId }) : { done: false, ref: '', reason: 'No bKash transaction id' };
  }
  const status = result.done ? 'REFUNDED' : 'REFUND_PENDING';
  const updated = await prisma.payment.update({
    where: { id: p.id },
    data: { status, refundRef: result.ref || undefined, failureReason: result.done || result.pending ? null : `Refund: ${result.reason ?? 'not confirmed'}`.slice(0, 300) },
  });
  if (!result.done) {
    logToDb({ level: result.pending ? 'WARN' : 'ERROR', source: 'payment', message: `Refund for ${p.txnId} needs attention: ${result.reason ?? 'processing at the gateway'}`, context: { provider: p.provider, amount: p.amount } });
  }
  NotificationService.notify(p.userId, {
    type: 'REFUND',
    title: { en: 'Refund on its way', bn: 'টাকা ফেরত দেওয়া হচ্ছে' },
    body: { en: `${money(p.amount)} will be returned to your ${p.method.toLowerCase()}`, bn: `${money(p.amount)} ফেরত দেওয়া হবে` },
    href: '/account',
  });
  return updated;
};

/** Where the browser lands after a gateway. */
const resultUrl = (p: Payment | null, status: ResultStatus) => {
  const q = new URLSearchParams({ status });
  if (p) q.set('id', p.id);
  return `${env.CLIENT_URL.replace(/\/+$/, '')}/payment/result?${q}`;
};
const statusOf = (p: Payment): ResultStatus => (p.status === 'PAID' || p.status === 'REFUNDED' || p.status === 'REFUND_PENDING' ? 'paid' : p.status === 'CANCELLED' ? 'cancelled' : p.status === 'PENDING' ? 'pending' : 'failed');

export const PaymentService = {
  ...crud,

  /** Gateways the web app may offer, in display order. */
  gateways(): PaymentGateway[] {
    const list: PaymentGateway[] = [];
    if (Bkash.configured()) list.push('BKASH');
    if (Sslcommerz.configured()) list.push('SSLCOMMERZ');
    if (demoEnabled()) list.push('DEMO');
    return list;
  },

  async checkout(input: CheckoutInput, user: AuthUser, idempotencyKey?: string): Promise<CheckoutResult> {
    if (!PaymentService.gateways().includes(input.gateway)) throw new AppError(422, 'This payment method is not available', 'GATEWAY_UNAVAILABLE');
    // a replayed key returns the first result (only demo payments keep a key: a gateway session is single use)
    if (idempotencyKey && input.gateway === 'DEMO') {
      const previous = await prisma.payment.findUnique({ where: { idempotencyKey } });
      if (previous) {
        if (previous.userId !== user.id) throw new AppError(409, 'This idempotency key was already used', 'IDEMPOTENCY_CONFLICT');
        return { payment: previous, replayed: true };
      }
    }
    const ref = await loadRef(input.purpose, input.refId);
    if (!ref || ref.userId !== user.id) throw new AppError(404, 'Nothing to pay for', 'NOT_FOUND');
    if (!ref.payable) throw new AppError(422, `This ${ref.label} can no longer be paid`, 'NOT_PAYABLE');
    const paid = await prisma.payment.findFirst({ where: { purpose: input.purpose, refId: input.refId, status: 'PAID', deletedAt: null } });
    if (paid) throw new AppError(409, `This ${ref.label} is already paid`, 'ALREADY_PAID');
    const txnId = newTxnId();

    if (input.gateway === 'DEMO') {
      try {
        const payment = await prisma.payment.create({
          data: { userId: user.id, purpose: input.purpose, refId: input.refId, amount: ref.amount, provider: 'MOCK', method: 'DEMO', txnId, idempotencyKey, status: 'PAID', paidAt: new Date() },
        });
        notifyPaid(payment);
        return { payment, replayed: false };
      } catch (err) {
        // the same key sent twice at once: the second insert loses the unique race
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002' && idempotencyKey) {
          return { payment: await prisma.payment.findUniqueOrThrow({ where: { idempotencyKey } }), replayed: true };
        }
        throw err;
      }
    }

    const payment = await prisma.payment.create({
      data: { userId: user.id, purpose: input.purpose, refId: input.refId, amount: ref.amount, provider: input.gateway, method: input.gateway, txnId, status: 'PENDING' },
    });
    try {
      if (input.gateway === 'SSLCOMMERZ') {
        const buyer = await prisma.user.findUniqueOrThrow({ where: { id: user.id }, select: { name: true, email: true, phone: true } });
        const s = await Sslcommerz.init({
          tranId: txnId,
          amount: ref.amount,
          productName: `TourPlan BD ${ref.label}`,
          customer: buyer,
          successUrl: api('/sslcommerz/success'),
          failUrl: api('/sslcommerz/fail'),
          cancelUrl: api('/sslcommerz/cancel'),
          ipnUrl: api('/sslcommerz/ipn'),
        });
        const updated = await prisma.payment.update({ where: { id: payment.id }, data: { gatewayRef: s.sessionKey || null } });
        return { payment: updated, redirectUrl: s.url, replayed: false };
      }
      const b = await Bkash.create({ invoice: txnId, amount: ref.amount, payerReference: user.id, callbackUrl: api('/bkash/callback') });
      const updated = await prisma.payment.update({ where: { id: payment.id }, data: { gatewayRef: b.paymentId } });
      return { payment: updated, redirectUrl: b.url, replayed: false };
    } catch (err) {
      await markUnpaid(payment, 'FAILED', err instanceof Error ? err.message : 'Gateway error');
      throw err;
    }
  },

  /** Old demo endpoint kept for clients that still send { method }. */
  async pay(input: PayInput, user: AuthUser, idempotencyKey?: string) {
    const { payment, replayed } = await PaymentService.checkout({ purpose: input.purpose, refId: input.refId, gateway: 'DEMO' }, user, idempotencyKey);
    return { payment, replayed };
  },

  /** SSLCommerz success redirect and IPN: confirm with the validation API, then check id and amount. */
  async sslcommerzSuccess(tranId: string, valId?: string): Promise<{ payment: Payment | null; url: string }> {
    const p = await prisma.payment.findFirst({ where: { txnId: tranId, provider: 'SSLCOMMERZ' } });
    if (!p) return { payment: null, url: resultUrl(null, 'failed') };
    if (!PAYABLE_STATES.includes(p.status as (typeof PAYABLE_STATES)[number])) return { payment: p, url: resultUrl(p, statusOf(p)) };
    if (!valId) return { payment: p, url: resultUrl(p, statusOf(p)) };
    const v = await Sslcommerz.validate(valId);
    if (!v.valid || v.tranId !== p.txnId || v.amount < p.amount) {
      logToDb({ level: 'WARN', source: 'payment', message: `SSLCommerz validation rejected ${p.txnId}`, context: { reason: v.reason, tranId: v.tranId, amount: v.amount, expected: p.amount } });
      const failed = await markUnpaid(p, 'FAILED', `Validation: ${v.reason ?? 'mismatch'}`);
      return { payment: failed, url: resultUrl(failed, statusOf(failed)) };
    }
    if (v.risky) logToDb({ level: 'WARN', source: 'payment', message: `SSLCommerz marked ${p.txnId} as risky: check before serving`, context: { bankTranId: v.bankTranId } });
    const paid = await markPaid(p, { gatewayTxnId: v.bankTranId, method: v.cardType || 'SSLCOMMERZ' });
    return { payment: paid, url: resultUrl(paid, statusOf(paid)) };
  },

  /** Fail or cancel redirect. Only a PENDING payment changes, so a forged post cannot undo a real payment. */
  async sslcommerzClosed(tranId: string, status: 'FAILED' | 'CANCELLED') {
    const p = await prisma.payment.findFirst({ where: { txnId: tranId, provider: 'SSLCOMMERZ' } });
    if (!p) return resultUrl(null, 'failed');
    const after = await markUnpaid(p, status, status === 'CANCELLED' ? 'Cancelled by the traveller' : 'Declined at the gateway');
    return resultUrl(after, statusOf(after));
  },

  /** bKash redirects here; the server executes the payment itself, so the query string is only a hint. */
  async bkashCallback(paymentId: string | undefined, status: string | undefined) {
    if (!paymentId) return resultUrl(null, 'failed');
    const p = await prisma.payment.findFirst({ where: { gatewayRef: paymentId, provider: 'BKASH' } });
    if (!p) return resultUrl(null, 'failed');
    if (!PAYABLE_STATES.includes(p.status as (typeof PAYABLE_STATES)[number])) return resultUrl(p, statusOf(p));
    if (status !== 'success') {
      const after = await markUnpaid(p, status === 'cancel' ? 'CANCELLED' : 'FAILED', status === 'cancel' ? 'Cancelled by the traveller' : 'Declined by bKash');
      return resultUrl(after, statusOf(after));
    }
    const r = await Bkash.execute(paymentId);
    if (!r.completed || (r.invoice && r.invoice !== p.txnId) || r.amount < p.amount) {
      logToDb({ level: 'WARN', source: 'payment', message: `bKash payment ${p.txnId} not completed`, context: { reason: r.reason, invoice: r.invoice, amount: r.amount, expected: p.amount } });
      const after = await markUnpaid(p, 'FAILED', r.reason ?? 'Not completed');
      return resultUrl(after, statusOf(after));
    }
    const paid = await markPaid(p, { gatewayTxnId: r.trxId, method: 'BKASH' });
    return resultUrl(paid, statusOf(paid));
  },

  listMy: (query: ListQuery, user: AuthUser) => crud.list({ ...query, limit: query.limit ?? 100 }, user, { userId: user.id }, true),

  /** Called when a booking or order is cancelled: a paid amount goes back to the buyer. */
  async refundFor(purpose: PaymentPurpose, refId: string) {
    const payments = await prisma.payment.findMany({ where: { purpose, refId, status: 'PAID', deletedAt: null } });
    for (const p of payments) await refundOne(p);
    return payments.length;
  },

  /** Admin: refund a paid payment, or mark a waiting refund as done after paying it back by hand. */
  async refund(id: string, user: AuthUser) {
    if (!isAdmin(user)) throw new AppError(403, 'Admin access required', 'FORBIDDEN');
    const payment = await prisma.payment.findFirst({ where: { id, deletedAt: null } });
    if (!payment) throw new AppError(404, 'Payment not found', 'NOT_FOUND');
    let result: Payment;
    if (payment.status === 'PAID') result = await refundOne(payment);
    else if (payment.status === 'REFUND_PENDING') result = await prisma.payment.update({ where: { id }, data: { status: 'REFUNDED', failureReason: null } });
    else throw new AppError(422, 'Only a paid payment can be refunded', 'NOT_REFUNDABLE');
    await prisma.auditLog.create({ data: { adminId: user.id, action: 'STATUS_REFUNDED', entity: 'Payment', entityId: id } }).catch(() => undefined);
    return result;
  },
};
