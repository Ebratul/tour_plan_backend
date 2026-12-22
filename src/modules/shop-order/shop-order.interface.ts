import type { OrderStatus } from '@prisma/client';
import type { LocalizedText } from '../../types/common';

export interface CreateShopOrderInput {
  shopId: string;
  items: { productId: string; qty: number }[];
  deliveryAddress: string;
  phone: string;
  note?: string;
}

export interface ShopOrderItemSnapshot {
  productId: string;
  name: LocalizedText;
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
