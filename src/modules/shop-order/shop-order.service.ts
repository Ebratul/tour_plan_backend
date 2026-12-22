import type { OrderStatus, Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { buildCrud, isAdmin, type ListQuery } from '../../utils/crud';
import type { AuthUser } from '../../types/express';
import { NEXT_STATUS, type CreateShopOrderInput, type ShopOrderItemSnapshot } from './shop-order.interface';
import { NotificationService } from '../notification/notification.service';
import { PaymentService } from '../payment/payment.service';

type Tx = Prisma.TransactionClient;

const crud = buildCrud({
  model: 'shopOrder',
  label: 'Shop order',
  plainSearch: ['shopName', 'phone', 'deliveryAddress'],
  filters: ['status', 'shopId'],
  sortable: ['createdAt', 'total'],
  privateRead: true,
  include: { user: { select: { id: true, name: true } } },
});

const nameEn = (n: unknown) => (n as { en: string }).en;

const mergeItems = (items: CreateShopOrderInput['items']) => {
  const map = new Map<string, number>();
  for (const i of items) map.set(i.productId, (map.get(i.productId) ?? 0) + i.qty);
  return [...map].map(([productId, qty]) => ({ productId, qty }));
};

/** Take stock with a conditional decrement so two buyers can never oversell. */
const reserve = async (tx: Tx, shopId: string, items: { productId: string; qty: number }[]) => {
  const rows = await tx.product.findMany({ where: { id: { in: items.map((i) => i.productId) }, deletedAt: null } });
  const snapshots: ShopOrderItemSnapshot[] = [];
  for (const { productId, qty } of items) {
    const row = rows.find((r) => r.id === productId);
    if (!row || !row.isActive) throw new AppError(404, 'A product in your cart is no longer sold', 'NOT_FOUND');
    if (row.shopId !== shopId) throw new AppError(400, 'All products must come from the same shop', 'MULTI_VENDOR_CART');
    const { count } = await tx.product.updateMany({ where: { id: productId, stock: { gte: qty } }, data: { stock: { decrement: qty } } });
    if (count !== 1) throw new AppError(409, row.stock > 0 ? `Only ${row.stock} of ${nameEn(row.name)} left` : `${nameEn(row.name)} is out of stock`, 'OUT_OF_STOCK');
    snapshots.push({ productId, name: row.name as unknown as ShopOrderItemSnapshot['name'], price: row.price, qty, subtotal: row.price * qty });
  }
  return snapshots;
};

const release = async (tx: Tx, items: Prisma.JsonValue) => {
  for (const i of items as unknown as ShopOrderItemSnapshot[]) {
    await tx.product.updateMany({ where: { id: i.productId }, data: { stock: { increment: i.qty } } });
  }
};

const STATUS_TEXT: Record<string, { en: string; bn: string }> = {
  ACCEPTED: { en: 'accepted your order', bn: 'আপনার অর্ডার গ্রহণ করেছে' },
  PREPARING: { en: 'is preparing your order', bn: 'আপনার অর্ডার প্রস্তুত করছে' },
  OUT_FOR_DELIVERY: { en: 'sent your order out for delivery', bn: 'আপনার অর্ডার ডেলিভারিতে পাঠিয়েছে' },
  DELIVERED: { en: 'delivered your order', bn: 'আপনার অর্ডার পৌঁছে দিয়েছে' },
  CANCELLED: { en: 'cancelled your order', bn: 'আপনার অর্ডার বাতিল করেছে' },
};

export const ShopOrderService = {
  ...crud,

  async create(input: CreateShopOrderInput, user: AuthUser) {
    const shop = await prisma.shop.findFirst({ where: { id: input.shopId, deletedAt: null, status: 'APPROVED' } });
    if (!shop) throw new AppError(404, 'Shop not found', 'NOT_FOUND');
    const items = mergeItems(input.items);
    const order = await prisma.$transaction(async (tx) => {
      const snapshots = await reserve(tx, shop.id, items);
      return tx.shopOrder.create({
        data: {
          userId: user.id,
          shopId: shop.id,
          ownerId: shop.ownerId,
          shopName: nameEn(shop.name),
          items: snapshots as unknown as Prisma.InputJsonValue,
          deliveryAddress: input.deliveryAddress,
          phone: input.phone,
          note: input.note,
          total: snapshots.reduce((s, i) => s + i.subtotal, 0),
        },
      });
    });
    NotificationService.notify(shop.ownerId, {
      type: 'ORDER',
      title: { en: 'New shop order', bn: 'নতুন দোকানের অর্ডার' },
      body: { en: `৳${order.total} · ${input.deliveryAddress}`, bn: `৳${order.total} · ${input.deliveryAddress}` },
      href: '/dashboard/shop-orders',
    });
    return order;
  },

  listMy: (q: ListQuery, user: AuthUser) => crud.list(q, user, { userId: user.id }, true),

  async updateStatus(id: string, status: OrderStatus, user: AuthUser) {
    const order = await prisma.shopOrder.findFirst({ where: { id, deletedAt: null } });
    if (!order) throw new AppError(404, 'Order not found', 'NOT_FOUND');
    if (!isAdmin(user) && order.ownerId !== user.id) throw new AppError(403, 'This order is not for your shop', 'NOT_OWNER');
    if (!isAdmin(user) && !NEXT_STATUS[order.status]?.includes(status)) {
      throw new AppError(422, `Cannot move order from ${order.status} to ${status}`, 'INVALID_TRANSITION');
    }
    const updated = await prisma.$transaction(async (tx) => {
      if (status === 'CANCELLED' && order.status !== 'CANCELLED') await release(tx, order.items);
      return tx.shopOrder.update({ where: { id }, data: { status } });
    });
    if (status === 'CANCELLED') await PaymentService.refundFor('SHOP_ORDER', id);
    const text = STATUS_TEXT[status];
    if (text) NotificationService.notify(order.userId, { type: 'ORDER', title: { en: `${order.shopName} ${text.en}`, bn: `${order.shopName} ${text.bn}` }, body: { en: `Order total ৳${order.total}`, bn: `মোট ৳${order.total}` }, href: '/account?tab=shop' });
    return updated;
  },

  async cancel(id: string, user: AuthUser) {
    const order = await prisma.shopOrder.findFirst({ where: { id, deletedAt: null } });
    if (!order) throw new AppError(404, 'Order not found', 'NOT_FOUND');
    if (order.userId !== user.id && order.ownerId !== user.id && !isAdmin(user)) throw new AppError(403, 'This order is not yours', 'NOT_OWNER');
    if (!['PLACED', 'ACCEPTED'].includes(order.status)) throw new AppError(422, 'The shop has packed this order. It cannot be cancelled now', 'CANNOT_CANCEL');
    const cancelled = await prisma.$transaction(async (tx) => {
      await release(tx, order.items);
      return tx.shopOrder.update({ where: { id }, data: { status: 'CANCELLED' } });
    });
    await PaymentService.refundFor('SHOP_ORDER', id);
    return cancelled;
  },
};
