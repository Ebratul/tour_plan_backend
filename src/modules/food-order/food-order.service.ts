import type { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/AppError';
import { buildCrud, isAdmin, type ListQuery } from '../../utils/crud';
import { dhakaToday } from '../../utils/date';
import type { AuthUser } from '../../types/express';
import { NEXT_STATUS, type CreateFoodOrderInput, type OrderItemSnapshot } from './food-order.interface';
import { NotificationService } from '../notification/notification.service';
import { PaymentService } from '../payment/payment.service';

type Tx = Prisma.TransactionClient;

const crud = buildCrud({
  model: 'foodOrder',
  label: 'Food order',
  plainSearch: ['vendorName', 'phone', 'deliveryAddress'],
  filters: ['status', 'vendorType', 'vendorId'],
  sortable: ['createdAt', 'total'],
  privateRead: true,
  include: { user: { select: { id: true, name: true } } },
});

const mergeItems = (items: CreateFoodOrderInput['items']) => {
  const map = new Map<string, number>();
  for (const i of items) map.set(i.itemId, (map.get(i.itemId) ?? 0) + i.qty);
  return [...map].map(([itemId, qty]) => ({ itemId, qty }));
};

/** Reserve restaurant items from today's menu. Returns snapshots. */
const reserveRestaurant = async (tx: Tx, vendorId: string, items: { itemId: string; qty: number }[]) => {
  const today = dhakaToday();
  const rows = await tx.menuItem.findMany({ where: { id: { in: items.map((i) => i.itemId) }, deletedAt: null } });
  const snapshots: OrderItemSnapshot[] = [];
  for (const { itemId, qty } of items) {
    const row = rows.find((r) => r.id === itemId);
    if (!row) throw new AppError(404, 'An item in your cart no longer exists', 'NOT_FOUND');
    if (row.restaurantId !== vendorId) throw new AppError(400, 'All items must come from the same restaurant', 'MULTI_VENDOR_CART');
    if (!row.isAvailable || row.todayDate?.getTime() !== today.getTime()) {
      throw new AppError(422, `${(row.name as { en: string }).en} is not on today's menu`, 'NOT_ON_TODAYS_MENU');
    }
    if (row.todayPortions !== null) {
      const { count } = await tx.menuItem.updateMany({ where: { id: itemId, soldToday: { lte: row.todayPortions - qty } }, data: { soldToday: { increment: qty } } });
      if (count !== 1) throw new AppError(409, `${(row.name as { en: string }).en} is sold out`, 'SOLD_OUT');
    }
    snapshots.push({ itemId, name: row.name as OrderItemSnapshot['name'], price: row.price, qty, subtotal: row.price * qty });
  }
  return snapshots;
};

/** Reserve home kitchen dishes cooked today. */
const reserveKitchen = async (tx: Tx, vendorId: string, items: { itemId: string; qty: number }[]) => {
  const today = dhakaToday();
  const rows = await tx.dish.findMany({ where: { id: { in: items.map((i) => i.itemId) }, deletedAt: null } });
  const snapshots: OrderItemSnapshot[] = [];
  for (const { itemId, qty } of items) {
    const row = rows.find((r) => r.id === itemId);
    if (!row) throw new AppError(404, 'A dish in your cart no longer exists', 'NOT_FOUND');
    if (row.kitchenId !== vendorId) throw new AppError(400, 'All dishes must come from the same kitchen', 'MULTI_VENDOR_CART');
    if (row.date.getTime() !== today.getTime()) throw new AppError(422, `${(row.name as { en: string }).en} is not cooked today`, 'NOT_ON_TODAYS_MENU');
    const { count } = await tx.dish.updateMany({ where: { id: itemId, soldPortions: { lte: row.maxPortions - qty } }, data: { soldPortions: { increment: qty } } });
    if (count !== 1) throw new AppError(409, `${(row.name as { en: string }).en} is sold out`, 'SOLD_OUT');
    snapshots.push({ itemId, name: row.name as OrderItemSnapshot['name'], price: row.price, qty, subtotal: row.price * qty });
  }
  return snapshots;
};

const releaseStock = async (tx: Tx, order: { vendorType: string; items: Prisma.JsonValue; createdAt: Date }) => {
  const items = order.items as unknown as OrderItemSnapshot[];
  for (const i of items) {
    if (order.vendorType === 'HOME_KITCHEN') await tx.dish.updateMany({ where: { id: i.itemId, soldPortions: { gte: i.qty } }, data: { soldPortions: { decrement: i.qty } } });
    else await tx.menuItem.updateMany({ where: { id: i.itemId, soldToday: { gte: i.qty }, todayDate: dhakaToday() }, data: { soldToday: { decrement: i.qty } } });
  }
};

const STATUS_TEXT: Record<string, { en: string; bn: string }> = {
  ACCEPTED: { en: 'accepted your order', bn: 'আপনার অর্ডার গ্রহণ করেছে' },
  PREPARING: { en: 'is preparing your order', bn: 'আপনার অর্ডার প্রস্তুত করছে' },
  OUT_FOR_DELIVERY: { en: 'sent your order out for delivery', bn: 'আপনার অর্ডার ডেলিভারিতে পাঠিয়েছে' },
  DELIVERED: { en: 'delivered your order', bn: 'আপনার অর্ডার পৌঁছে দিয়েছে' },
  CANCELLED: { en: 'cancelled your order', bn: 'আপনার অর্ডার বাতিল করেছে' },
};

export const FoodOrderService = {
  ...crud,

  async create(input: CreateFoodOrderInput, user: AuthUser) {
    const vendor =
      input.vendorType === 'RESTAURANT'
        ? await prisma.restaurant.findFirst({ where: { id: input.vendorId, deletedAt: null, status: 'APPROVED' } })
        : await prisma.homeKitchen.findFirst({ where: { id: input.vendorId, deletedAt: null, status: 'APPROVED' } });
    if (!vendor) throw new AppError(404, 'Vendor not found', 'NOT_FOUND');
    const items = mergeItems(input.items);

    const order = await prisma.$transaction(async (tx) => {
      const snapshots = input.vendorType === 'RESTAURANT' ? await reserveRestaurant(tx, vendor.id, items) : await reserveKitchen(tx, vendor.id, items);
      return tx.foodOrder.create({
        data: {
          userId: user.id,
          vendorType: input.vendorType,
          vendorId: vendor.id,
          ownerId: vendor.ownerId,
          vendorName: (vendor.name as { en: string }).en,
          items: snapshots as unknown as Prisma.InputJsonValue,
          deliveryAddress: input.deliveryAddress,
          phone: input.phone,
          note: input.note,
          total: snapshots.reduce((s, i) => s + i.subtotal, 0),
        },
      });
    });
    NotificationService.notify(vendor.ownerId, {
      type: 'ORDER',
      title: { en: 'New food order', bn: 'নতুন খাবারের অর্ডার' },
      body: { en: `৳${order.total} · ${input.deliveryAddress}`, bn: `৳${order.total} · ${input.deliveryAddress}` },
      href: '/dashboard/food-orders',
    });
    return order;
  },

  listMy: (q: ListQuery, user: AuthUser) => crud.list(q, user, { userId: user.id }, true),

  async updateStatus(id: string, status: keyof typeof NEXT_STATUS | 'DELIVERED' | 'CANCELLED', user: AuthUser) {
    const order = await prisma.foodOrder.findFirst({ where: { id, deletedAt: null } });
    if (!order) throw new AppError(404, 'Order not found', 'NOT_FOUND');
    if (!isAdmin(user) && order.ownerId !== user.id) throw new AppError(403, 'This order is not for your kitchen', 'NOT_OWNER');
    if (!isAdmin(user) && !NEXT_STATUS[order.status]?.includes(status)) {
      throw new AppError(422, `Cannot move order from ${order.status} to ${status}`, 'INVALID_TRANSITION');
    }
    const updated = await prisma.$transaction(async (tx) => {
      if (status === 'CANCELLED' && order.status !== 'CANCELLED') await releaseStock(tx, order);
      return tx.foodOrder.update({ where: { id }, data: { status } });
    });
    if (status === 'CANCELLED') await PaymentService.refundFor('FOOD_ORDER', id);
    const text = STATUS_TEXT[status];
    if (text) NotificationService.notify(order.userId, { type: 'ORDER', title: { en: `${order.vendorName} ${text.en}`, bn: `${order.vendorName} ${text.bn}` }, body: { en: `Order total ৳${order.total}`, bn: `মোট ৳${order.total}` }, href: '/account?tab=orders' });
    return updated;
  },

  async cancel(id: string, user: AuthUser) {
    const order = await prisma.foodOrder.findFirst({ where: { id, deletedAt: null } });
    if (!order) throw new AppError(404, 'Order not found', 'NOT_FOUND');
    if (order.userId !== user.id && order.ownerId !== user.id && !isAdmin(user)) throw new AppError(403, 'This order is not yours', 'NOT_OWNER');
    if (!['PLACED', 'ACCEPTED'].includes(order.status)) throw new AppError(422, 'The kitchen has started cooking. This order cannot be cancelled', 'CANNOT_CANCEL');
    const cancelled = await prisma.$transaction(async (tx) => {
      await releaseStock(tx, order);
      return tx.foodOrder.update({ where: { id }, data: { status: 'CANCELLED' } });
    });
    await PaymentService.refundFor('FOOD_ORDER', id);
    return cancelled;
  },
};
