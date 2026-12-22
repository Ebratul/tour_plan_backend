import crypto from 'node:crypto';
import { Prisma, type PaymentPurpose } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { buildCrud, isAdmin, type ListQuery } from '../../utils/crud';
import type { AuthUser } from '../../types/express';
import { NotificationService } from '../notification/notification.service';
import type { PayableRef, PayInput, PaymentProvider } from './payment.interface';

const crud = buildCrud({
  model: 'payment',
  label: 'Payment',
  ownerField: 'userId',
  plainSearch: ['txnId', 'refId'],
  filters: ['status', 'purpose'],
  sortable: ['createdAt', 'amount'],
  include: { user: { select: { id: true, name: true, email: true } } },
  privateRead: true,
});

/** Always succeeds. Replace with a real gateway behind the same interface. */
const mockProvider: PaymentProvider = {
  name: 'MOCK',
  charge: async () => ({ ok: true, txnId: `MOCK-${crypto.randomBytes(5).toString('hex').toUpperCase()}` }),
};

const money = (n: number) => `৳${n.toLocaleString('en-US')}`;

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

export const PaymentService = {
  ...crud,

  async pay(input: PayInput, user: AuthUser, idempotencyKey?: string) {
    if (idempotencyKey) {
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

    const result = await mockProvider.charge({ amount: ref.amount, method: input.method, reference: input.refId });
    try {
      const payment = await prisma.payment.create({
        data: {
          userId: user.id, purpose: input.purpose, refId: input.refId, amount: ref.amount, provider: mockProvider.name,
          method: input.method, txnId: result.txnId, idempotencyKey, status: result.ok ? 'PAID' : 'FAILED',
        },
      });
      if (result.ok) {
        NotificationService.notify(user.id, {
          type: 'PAYMENT',
          title: { en: 'Payment received', bn: 'পেমেন্ট সম্পন্ন' },
          body: { en: `${money(ref.amount)} paid for your ${ref.label}`, bn: `${money(ref.amount)} পরিশোধ হয়েছে` },
          href: '/account',
        });
      }
      return { payment, replayed: false };
    } catch (err) {
      // the same key sent twice at once: the second insert loses the unique race
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002' && idempotencyKey) {
        return { payment: await prisma.payment.findUniqueOrThrow({ where: { idempotencyKey } }), replayed: true };
      }
      throw err;
    }
  },

  listMy: (query: ListQuery, user: AuthUser) => crud.list({ ...query, limit: query.limit ?? 100 }, user, { userId: user.id }, true),

  /** Called when a booking or order is cancelled: a paid amount goes back to the buyer. */
  async refundFor(purpose: PaymentPurpose, refId: string) {
    const payments = await prisma.payment.findMany({ where: { purpose, refId, status: 'PAID', deletedAt: null } });
    for (const p of payments) {
      await prisma.payment.update({ where: { id: p.id }, data: { status: 'REFUNDED' } });
      NotificationService.notify(p.userId, {
        type: 'REFUND',
        title: { en: 'Refund on its way', bn: 'টাকা ফেরত দেওয়া হচ্ছে' },
        body: { en: `${money(p.amount)} will be returned to your ${p.method.toLowerCase()}`, bn: `${money(p.amount)} ফেরত দেওয়া হবে` },
        href: '/account',
      });
    }
    return payments.length;
  },

  async refund(id: string, user: AuthUser) {
    if (!isAdmin(user)) throw new AppError(403, 'Admin access required', 'FORBIDDEN');
    const payment = await prisma.payment.findFirst({ where: { id, deletedAt: null } });
    if (!payment) throw new AppError(404, 'Payment not found', 'NOT_FOUND');
    if (payment.status !== 'PAID') throw new AppError(422, 'Only a paid payment can be refunded', 'NOT_REFUNDABLE');
    await PaymentService.refundFor(payment.purpose, payment.refId);
    await prisma.auditLog.create({ data: { adminId: user.id, action: 'STATUS_REFUNDED', entity: 'Payment', entityId: id } }).catch(() => undefined);
    return prisma.payment.findUniqueOrThrow({ where: { id } });
  },
};
