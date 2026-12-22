import type { OrderStatus, VendorType } from '@prisma/client';

export interface OrderItemInput {
  itemId: string;
  qty: number;
}

export interface CreateFoodOrderInput {
  vendorType: VendorType;
  vendorId: string;
  items: OrderItemInput[];
  deliveryAddress: string;
  phone: string;
  note?: string;
}

export interface OrderItemSnapshot {
  itemId: string;
  name: { en: string; bn: string };
  price: number;
  qty: number;
  subtotal: number;
}

export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  PLACED: ['ACCEPTED', 'CANCELLED'],
  ACCEPTED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['OUT_FOR_DELIVERY'],
  OUT_FOR_DELIVERY: ['DELIVERED'],
};
